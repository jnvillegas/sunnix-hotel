'use server';

import { cache } from 'react';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { AuthorizationError, requireOperatorSession } from '@/lib/auth/sessionGuard';
import { toUuidOrNull } from '@/lib/utils/uuid';
import type {
  EstadoSesionOperativa,
  HabitacionCardData,
  EsquemaTarifa,
  EstadoHabitacion,
} from '@/types';
import type { Json } from '@/types/database';

const getHabitacionesRackCached = cache(async (): Promise<HabitacionCardData[]> => {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();

    const [{ data: habitaciones, error: habError }, fullEstadias] = await Promise.all([
      supabase
        .from('habitaciones')
        .select(`
          id,
          numero,
          estado,
          categoria_id,
          categorias_habitacion (
            id,
            nombre
          )
        `)
        .order('numero', { ascending: true }),
      supabase
        .from('estadias')
        .select(
          'id, habitacion_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, duracion_minutos, esquema_tarifa'
        )
        .eq('estado', 'ACTIVA'),
    ]);

    if (habError || !habitaciones || habitaciones.length === 0) {
      return [];
    }

    let estadiasActivas: Array<{
      id: string;
      habitacion_id: string;
      fecha_ingreso: string;
      fecha_vencimiento_estimada: string;
      tipo_turno: string;
      patente_vehiculo: string | null;
      monto_tiempo?: number | null;
      monto_consumos?: number | null;
      duracion_minutos?: number | null;
      esquema_tarifa?: string | null;
    }> = [];

    if (fullEstadias.error) {
      const fallbackEstadias = await supabase
        .from('estadias')
        .select(
          'id, habitacion_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos'
        )
        .eq('estado', 'ACTIVA');
      estadiasActivas = fallbackEstadias.data || [];
    } else {
      estadiasActivas = fullEstadias.data || [];
    }

    const estadiaMap = new Map(estadiasActivas.map((e) => [e.habitacion_id, e]));

    return habitaciones
      .map((h) => {
        const categoriaData = Array.isArray(h.categorias_habitacion)
          ? h.categorias_habitacion[0]
          : h.categorias_habitacion;

        const estadia = estadiaMap.get(h.id);

        return {
          id: h.id,
          numero: h.numero,
          estado_actual: h.estado,
          categoria: {
            id: h.categoria_id,
            nombre: categoriaData?.nombre || 'Estándar',
          },
          estadia_activa: estadia
            ? {
                id: estadia.id,
                fecha_ingreso: estadia.fecha_ingreso,
                fecha_vencimiento_estimada: estadia.fecha_vencimiento_estimada,
                es_pernocte: estadia.tipo_turno === 'PERNOCTE',
                patente_vehiculo: estadia.patente_vehiculo,
                monto_tiempo: Number(estadia.monto_tiempo) || 0,
                monto_consumos: Number(estadia.monto_consumos) || 0,
                duracion_minutos: estadia.duracion_minutos ?? null,
                esquema_tarifa: (estadia.esquema_tarifa as EsquemaTarifa | null) ?? null,
              }
            : null,
        };
      })
      .sort((a, b) => Number(a.numero) - Number(b.numero));
  } catch (err) {
    console.error('Error loading rooms rack:', err);
    return [];
  }
});

/**
 * Returns all rooms with their category and active stay (if any).
 * Deduplicated per request via React.cache.
 */
export async function getHabitacionesRack(): Promise<HabitacionCardData[]> {
  return getHabitacionesRackCached();
}

export interface CategoriaHabitacionOption {
  id: string;
  nombre: string;
}

export async function getCategoriasHabitacionAction(): Promise<CategoriaHabitacionOption[]> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('categorias_habitacion')
      .select('id, nombre')
      .order('nombre', { ascending: true });

    if (error || !data) return [];
    return data;
  } catch (err) {
    console.error('Error loading room categories:', err);
    return [];
  }
}

export interface UpdateHabitacionInput {
  id: string;
  numero: string;
  categoria_id: string;
  estado: EstadoHabitacion;
}

export interface HabitacionAdminResult {
  success?: boolean;
  error?: string;
  habitacion?: {
    id: string;
    numero: string;
    estado_actual: EstadoHabitacion;
    categoria: { id: string; nombre: string };
  };
}

const VALID_ESTADOS_HABITACION: EstadoHabitacion[] = [
  'LIBRE',
  'OCUPADA',
  'POR_VENCER',
  'EN_COBRO',
  'LIMPIEZA',
  'MANTENIMIENTO',
  'BLOQUEADA',
];

/**
 * [ADMIN] Updates a room's number, category, or operational status.
 */
export async function updateHabitacionAction(
  input: UpdateHabitacionInput
): Promise<HabitacionAdminResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado: solo el rol ADMIN puede editar habitaciones.' };
  }

  const validId = toUuidOrNull(input.id);
  const validCategoriaId = toUuidOrNull(input.categoria_id);
  const numero = String(input.numero ?? '').trim();

  if (!validId) return { error: 'Identificador de habitación inválido.' };
  if (!validCategoriaId) return { error: 'Categoría de habitación inválida.' };
  if (!numero || numero.length > 16) {
    return { error: 'El número de habitación debe tener entre 1 y 16 caracteres.' };
  }
  if (!VALID_ESTADOS_HABITACION.includes(input.estado)) {
    return { error: 'Estado de habitación inválido.' };
  }

  try {
    const supabase = await createClient();

    const { data: activeStay } = await supabase
      .from('estadias')
      .select('id')
      .eq('habitacion_id', validId)
      .eq('estado', 'ACTIVA')
      .maybeSingle();

    if (
      activeStay &&
      input.estado !== 'OCUPADA' &&
      input.estado !== 'POR_VENCER' &&
      input.estado !== 'EN_COBRO'
    ) {
      return {
        error:
          'La habitación tiene una estadía activa. Finalizá el check-out antes de liberarla o bloquearla.',
      };
    }

    const { data, error } = await supabase
      .from('habitaciones')
      .update({
        numero,
        categoria_id: validCategoriaId,
        estado: input.estado,
      })
      .eq('id', validId)
      .select('id, numero, estado, categoria_id, categorias_habitacion ( id, nombre )')
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        return { error: `Ya existe otra habitación con el número "${numero}".` };
      }
      console.error('Error updating room:', error);
      return { error: 'No se pudo actualizar la habitación.' };
    }

    if (!data) {
      return { error: 'No se encontró la habitación.' };
    }

    const categoriaData = Array.isArray(data.categorias_habitacion)
      ? data.categorias_habitacion[0]
      : data.categorias_habitacion;

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'ACTUALIZACION_HABITACION',
      tabla_afectada: 'habitaciones',
      registro_id: validId,
      detalles: {
        habitacion_id: validId,
        numero: data.numero,
        categoria_id: validCategoriaId,
        estado: data.estado,
        operador: sesion.usuario.nombre_completo,
      } as unknown as Json,
    });

    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard');

    return {
      success: true,
      habitacion: {
        id: data.id,
        numero: data.numero,
        estado_actual: data.estado,
        categoria: {
          id: data.categoria_id,
          nombre: categoriaData?.nombre || 'Estándar',
        },
      },
    };
  } catch (err) {
    console.error('Unexpected error updating room:', err);
    return { error: 'Ocurrió un error inesperado al actualizar la habitación.' };
  }
}

/**
 * [ADMIN] Deletes a room if it has no active stay or blocking references.
 */
export async function deleteHabitacionAction(
  habitacionId: string
): Promise<HabitacionAdminResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado: solo el rol ADMIN puede eliminar habitaciones.' };
  }

  const validId = toUuidOrNull(habitacionId);
  if (!validId) return { error: 'Identificador de habitación inválido.' };

  try {
    const supabase = await createClient();

    const { data: activeStay } = await supabase
      .from('estadias')
      .select('id')
      .eq('habitacion_id', validId)
      .eq('estado', 'ACTIVA')
      .maybeSingle();

    if (activeStay) {
      return { error: 'No se puede eliminar una habitación con una estadía activa.' };
    }

    const { data, error } = await supabase
      .from('habitaciones')
      .delete()
      .eq('id', validId)
      .select('id, numero')
      .maybeSingle();

    if (error) {
      if (error.code === '23503') {
        return {
          error:
            'No se puede eliminar esta habitación porque tiene historial de estadías o registros asociados. Podés cambiar su estado a BLOQUEADA o MANTENIMIENTO.',
        };
      }
      console.error('Error deleting room:', error);
      return { error: 'No se pudo eliminar la habitación.' };
    }

    if (!data) {
      return { error: 'La habitación no existe o ya fue eliminada.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'BAJA_HABITACION',
      tabla_afectada: 'habitaciones',
      registro_id: validId,
      detalles: {
        habitacion_id: validId,
        numero: data.numero,
        operador: sesion.usuario.nombre_completo,
      } as unknown as Json,
    });

    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard');

    return { success: true };
  } catch (err) {
    console.error('Unexpected error deleting room:', err);
    return { error: 'Ocurrió un error inesperado al eliminar la habitación.' };
  }
}
