'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { toUuidOrNull } from '@/lib/utils/uuid';
import { getRoomCoverPhoto, normalizeRoomFotos } from '@/lib/rooms/roomPhotos';
import type {
  ControlLimpiezaData,
  EstadoSesionOperativa,
  HabitacionLimpiezaCardData,
  TareaLimpiezaItem,
  PersonalMucamaItem,
  IniciarLimpiezaInput,
  FinalizarLimpiezaInput,
  ReasignarLimpiezaInput,
} from '@/types';
import { revalidatePath } from 'next/cache';

export async function getControlLimpiezaAction(): Promise<ControlLimpiezaData> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA'],
  });

  try {
    const supabase = await createClient();

    const [fullRoomsRes, { data: dbMucamas }] = await Promise.all([
      supabase
        .from('habitaciones')
        .select(
          'id, numero, fotos, estado, updated_at, categorias_habitacion ( nombre, tarifa_base_bloque, duracion_bloque_minutos )'
        )
        .order('numero', { ascending: true }),
      supabase
        .from('perfiles')
        .select('id, nombre_completo, rol, activo')
        .eq('rol', 'MUCAMA')
        .eq('activo', true)
        .order('nombre_completo', { ascending: true }),
    ]);

    let dbRooms: Array<{
      id: string;
      numero: string;
      fotos?: unknown;
      estado: string;
      updated_at: string;
      categorias_habitacion:
        | { nombre: string; tarifa_base_bloque: number; duracion_bloque_minutos: number }
        | Array<{ nombre: string; tarifa_base_bloque: number; duracion_bloque_minutos: number }>
        | null;
    }> = [];

    if (fullRoomsRes.error) {
      const fallbackRoomsRes = await supabase
        .from('habitaciones')
        .select(
          'id, numero, estado, updated_at, categorias_habitacion ( nombre, tarifa_base_bloque, duracion_bloque_minutos )'
        )
        .order('numero', { ascending: true });
      dbRooms = fallbackRoomsRes.data || [];
    } else {
      dbRooms = fullRoomsRes.data || [];
    }

    const personalMucamas: PersonalMucamaItem[] = (dbMucamas || []).map((m) => ({
      id: m.id,
      nombre: m.nombre_completo,
      puesto: 'Mucama',
      disponible: true,
      habitacionesAsignadas: 0,
    }));

    const habitaciones: HabitacionLimpiezaCardData[] = (dbRooms || [])
      .map((room) => {
        const catObj = Array.isArray(room.categorias_habitacion)
          ? room.categorias_habitacion[0]
          : room.categorias_habitacion;
        const categoriaNombre = catObj?.nombre || 'Estándar';
        const tarifaBase = Number(catObj?.tarifa_base_bloque) || 0;
        const estado: HabitacionLimpiezaCardData['estado'] =
          room.estado === 'LIBRE'
            ? 'DISPONIBLE'
            : room.estado === 'OCUPADA' ||
                room.estado === 'POR_VENCER' ||
                room.estado === 'EN_COBRO'
              ? 'OCUPADA'
              : room.estado === 'LIMPIEZA'
                ? 'LIMPIEZA'
                : 'MANTENIMIENTO';

        return {
          id: room.id,
          numero: room.numero,
          categoria: categoriaNombre,
          estado,
          fotoUrl: getRoomCoverPhoto(room.numero, normalizeRoomFotos(room.fotos)),
          tarifaStr:
            tarifaBase > 0 ? `$ ${tarifaBase.toLocaleString('es-AR')}` : '—',
        };
      })
      .sort((a, b) => Number(a.numero) - Number(b.numero));

    const tareas: TareaLimpiezaItem[] = habitaciones
      .filter((h) => h.estado === 'LIMPIEZA')
      .map((h) => ({
        id: `tsk-${h.id}`,
        habitacionId: h.id,
        numero: h.numero,
        categoria: h.categoria,
        estado: 'PENDIENTE',
        horaSalidaHuesped: '--:--',
        tiempoEstimadoMinutos: 20,
        tiempoTranscurridoMinutos: 0,
        porcentajeAvance: 0,
      }));

    const disponibles = habitaciones.filter((h) => h.estado === 'DISPONIBLE').length;
    const ocupadas = habitaciones.filter((h) => h.estado === 'OCUPADA').length;
    const enLimpieza = habitaciones.filter((h) => h.estado === 'LIMPIEZA').length;
    const mantenimiento = habitaciones.filter((h) => h.estado === 'MANTENIMIENTO').length;

    return {
      kpis: {
        total: habitaciones.length,
        disponibles,
        ocupadas,
        enLimpieza,
        mantenimiento,
      },
      habitaciones,
      tareas,
      personalMucamas,
    };
  } catch (err) {
    console.error('Error loading housekeeping data:', err);
    return {
      kpis: {
        total: 0,
        disponibles: 0,
        ocupadas: 0,
        enLimpieza: 0,
        mantenimiento: 0,
      },
      habitaciones: [],
      tareas: [],
      personalMucamas: [],
    };
  }
}

export async function finalizarLimpiezaAction(input: FinalizarLimpiezaInput) {
  try {
    await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Acceso denegado.' };
  }

  const habitacionId = toUuidOrNull(input.habitacionId);
  if (!habitacionId) {
    return { success: false, error: 'Identificador de habitación inválido.' };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc('rpc_limpieza_cambiar_estado', {
      p_habitacion_id: habitacionId,
      p_nuevo_estado: 'LIBRE',
      p_observaciones: input.observaciones?.trim().slice(0, 300) || null,
    });

    if (error) {
      console.error('rpc_limpieza_cambiar_estado (LIBRE) error:', error);
      return { success: false, error: 'No se pudo registrar la finalización de limpieza.' };
    }

    revalidatePath('/dashboard/limpieza');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard');

    return { success: true, message: 'Habitación higienizada y habilitada como DISPONIBLE' };
  } catch (error) {
    console.error('Error finalizing cleaning:', error);
    return { success: false, error: 'No se pudo registrar la finalización de limpieza.' };
  }
}

export async function iniciarLimpiezaAction(input: IniciarLimpiezaInput) {
  try {
    await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Acceso denegado.' };
  }

  const habitacionId = toUuidOrNull(input.habitacionId);
  if (!habitacionId) {
    return { success: false, error: 'Identificador de habitación inválido.' };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc('rpc_limpieza_cambiar_estado', {
      p_habitacion_id: habitacionId,
      p_nuevo_estado: 'LIMPIEZA',
      p_observaciones: input.observaciones?.trim().slice(0, 300) || null,
    });

    if (error) {
      console.error('rpc_limpieza_cambiar_estado (LIMPIEZA) error:', error);
      return { success: false, error: 'No se pudo iniciar la limpieza.' };
    }

    revalidatePath('/dashboard/limpieza');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard');

    return { success: true, message: 'Limpieza iniciada con éxito' };
  } catch (error) {
    console.error('Error starting cleaning:', error);
    return { success: false, error: 'No se pudo iniciar la limpieza.' };
  }
}

export async function reasignarLimpiezaAction(input: ReasignarLimpiezaInput) {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Acceso denegado.' };
  }

  const habitacionId = toUuidOrNull(input.habitacionId);
  if (!habitacionId) {
    return { success: false, error: 'Identificador de habitación inválido.' };
  }

  const supabase = await createClient();

  try {
    const { error } = await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'REASIGNACION_LIMPIEZA',
      tabla_afectada: 'habitaciones',
      registro_id: habitacionId,
      detalles: {
        habitacionId,
        nuevoPersonalId: input.personalId,
        operador: sesion.usuario.nombre_completo,
        motivo: input.motivo?.trim().slice(0, 300) || 'Reasignación de turno/rotación',
        timestamp: new Date().toISOString(),
      },
    });

    if (error) {
      console.error('Error reassigning cleaning:', error);
      return { success: false, error: 'No se pudo reasignar el personal.' };
    }

    revalidatePath('/dashboard/limpieza');

    return { success: true, message: 'Personal reasignado con éxito' };
  } catch (error) {
    console.error('Error reassigning cleaning:', error);
    return { success: false, error: 'No se pudo reasignar el personal.' };
  }
}
