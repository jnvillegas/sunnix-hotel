'use server';

import { cache } from 'react';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { AuthorizationError, requireOperatorSession } from '@/lib/auth/sessionGuard';
import { normalizeRoomFotos } from '@/lib/rooms/roomPhotos';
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

    const [fullHabitaciones, fullEstadias] = await Promise.all([
      supabase
        .from('habitaciones')
        .select(`
          id,
          numero,
          nombre,
          fotos,
          estado,
          updated_at,
          categoria_id,
          categorias_habitacion (
            id,
            nombre,
            tarifa_base_bloque,
            duracion_bloque_minutos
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

    let habitaciones: Array<{
      id: string;
      numero: string;
      nombre?: string | null;
      fotos?: unknown;
      estado: EstadoHabitacion;
      updated_at?: string | null;
      categoria_id: string;
      categorias_habitacion:
        | {
            id: string;
            nombre: string;
            tarifa_base_bloque?: number | null;
            duracion_bloque_minutos?: number | null;
          }
        | Array<{
            id: string;
            nombre: string;
            tarifa_base_bloque?: number | null;
            duracion_bloque_minutos?: number | null;
          }>
        | null;
    }> = [];

    if (fullHabitaciones.error) {
      // Graceful fallback when nombre/fotos columns have not been migrated yet
      const fallbackHabitaciones = await supabase
        .from('habitaciones')
        .select(`
          id,
          numero,
          estado,
          updated_at,
          categoria_id,
          categorias_habitacion (
            id,
            nombre,
            tarifa_base_bloque,
            duracion_bloque_minutos
          )
        `)
        .order('numero', { ascending: true });

      if (fallbackHabitaciones.error || !fallbackHabitaciones.data?.length) {
        return [];
      }
      habitaciones = fallbackHabitaciones.data;
    } else if (!fullHabitaciones.data || fullHabitaciones.data.length === 0) {
      return [];
    } else {
      habitaciones = fullHabitaciones.data;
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
          nombre: h.nombre ?? null,
          fotos: normalizeRoomFotos(h.fotos),
          estado_actual: h.estado,
          updated_at: h.updated_at ?? null,
          categoria: {
            id: h.categoria_id,
            nombre: categoriaData?.nombre || 'Estándar',
            tarifa_base_bloque:
              categoriaData?.tarifa_base_bloque != null
                ? Number(categoriaData.tarifa_base_bloque)
                : null,
            duracion_bloque_minutos:
              categoriaData?.duracion_bloque_minutos != null
                ? Number(categoriaData.duracion_bloque_minutos)
                : null,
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
  nombre?: string | null;
  fotos?: string[];
}

export interface HabitacionAdminResult {
  success?: boolean;
  error?: string;
  habitacion?: {
    id: string;
    numero: string;
    nombre?: string | null;
    fotos?: string[];
    estado_actual: EstadoHabitacion;
    updated_at?: string | null;
    categoria: {
      id: string;
      nombre: string;
      tarifa_base_bloque?: number | null;
      duracion_bloque_minutos?: number | null;
    };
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

    const normalizedNombre =
      input.nombre !== undefined ? input.nombre?.trim().slice(0, 80) || null : undefined;
    const normalizedFotos =
      input.fotos !== undefined ? normalizeRoomFotos(input.fotos) : undefined;

    const updatePayload: {
      numero: string;
      categoria_id: string;
      estado: EstadoHabitacion;
      nombre?: string | null;
      fotos?: string[];
    } = {
      numero,
      categoria_id: validCategoriaId,
      estado: input.estado,
    };

    if (normalizedNombre !== undefined) {
      updatePayload.nombre = normalizedNombre;
    }
    if (normalizedFotos !== undefined) {
      updatePayload.fotos = normalizedFotos;
    }

    let updatedRow: {
      id: string;
      numero: string;
      nombre?: string | null;
      fotos?: unknown;
      estado: EstadoHabitacion;
      updated_at?: string | null;
      categoria_id: string;
      categorias_habitacion:
        | {
            id: string;
            nombre: string;
            tarifa_base_bloque?: number | null;
            duracion_bloque_minutos?: number | null;
          }
        | Array<{
            id: string;
            nombre: string;
            tarifa_base_bloque?: number | null;
            duracion_bloque_minutos?: number | null;
          }>
        | null;
    } | null = null;

    const fullUpdate = await supabase
      .from('habitaciones')
      .update(updatePayload)
      .eq('id', validId)
      .select(
        'id, numero, nombre, fotos, estado, updated_at, categoria_id, categorias_habitacion ( id, nombre, tarifa_base_bloque, duracion_bloque_minutos )'
      )
      .maybeSingle();

    if (fullUpdate.error) {
      if (fullUpdate.error.code === '23505') {
        return { error: `Ya existe otra habitación con el número "${numero}".` };
      }

      const missingColumn =
        fullUpdate.error.code === '42703' ||
        /column .* (nombre|fotos)/i.test(fullUpdate.error.message || '');

      if (missingColumn) {
        const wantsCustomFields =
          Boolean(normalizedNombre) ||
          (normalizedFotos !== undefined && normalizedFotos.length > 0);
        if (wantsCustomFields) {
          return {
            error:
              'La base de datos aún no tiene las columnas nombre/fotos. Ejecute la migración 20261230_hm3_habitaciones_nombre_fotos.sql en Supabase.',
          };
        }

        const fallbackUpdate = await supabase
          .from('habitaciones')
          .update({
            numero,
            categoria_id: validCategoriaId,
            estado: input.estado,
          })
          .eq('id', validId)
          .select(
            'id, numero, estado, updated_at, categoria_id, categorias_habitacion ( id, nombre, tarifa_base_bloque, duracion_bloque_minutos )'
          )
          .maybeSingle();

        if (fallbackUpdate.error) {
          console.error('Error updating room (fallback):', fallbackUpdate.error);
          return { error: 'No se pudo actualizar la habitación.' };
        }
        updatedRow = fallbackUpdate.data;
      } else {
        console.error('Error updating room:', fullUpdate.error);
        return { error: 'No se pudo actualizar la habitación.' };
      }
    } else {
      updatedRow = fullUpdate.data;
    }

    if (!updatedRow) {
      return { error: 'No se encontró la habitación.' };
    }

    const categoriaData = Array.isArray(updatedRow.categorias_habitacion)
      ? updatedRow.categorias_habitacion[0]
      : updatedRow.categorias_habitacion;

    const finalFotos = normalizeRoomFotos(updatedRow.fotos);
    const finalNombre = updatedRow.nombre ?? null;

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'ACTUALIZACION_HABITACION',
      tabla_afectada: 'habitaciones',
      registro_id: validId,
      detalles: {
        habitacion_id: validId,
        numero: updatedRow.numero,
        nombre: finalNombre,
        fotos_count: finalFotos.length,
        categoria_id: validCategoriaId,
        estado: updatedRow.estado,
        operador: sesion.usuario.nombre_completo,
      } as unknown as Json,
    });

    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/limpieza');
    revalidatePath('/dashboard');

    return {
      success: true,
      habitacion: {
        id: updatedRow.id,
        numero: updatedRow.numero,
        nombre: finalNombre,
        fotos: finalFotos,
        estado_actual: updatedRow.estado,
        updated_at: updatedRow.updated_at ?? null,
        categoria: {
          id: updatedRow.categoria_id,
          nombre: categoriaData?.nombre || 'Estándar',
          tarifa_base_bloque:
            categoriaData?.tarifa_base_bloque != null
              ? Number(categoriaData.tarifa_base_bloque)
              : null,
          duracion_bloque_minutos:
            categoriaData?.duracion_bloque_minutos != null
              ? Number(categoriaData.duracion_bloque_minutos)
              : null,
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

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_ROOM_PHOTO_BYTES = 5 * 1024 * 1024; // 5MB
const ROOM_PHOTOS_BUCKET = 'habitaciones-fotos';

/**
 * [ADMIN] Uploads a room photo to Supabase Storage and returns its public URL.
 */
export async function uploadHabitacionFotoAction(
  formData: FormData
): Promise<{ url?: string; error?: string }> {
  try {
    await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado: solo el rol ADMIN puede subir fotos de habitaciones.' };
  }

  const rawRoomId = formData.get('roomId');
  const validRoomId = toUuidOrNull(typeof rawRoomId === 'string' ? rawRoomId : null);
  if (!validRoomId) {
    return { error: 'Identificador de habitación inválido.' };
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'Seleccione una imagen válida para subir.' };
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return { error: 'Formato no permitido. Use imágenes JPG, PNG o WebP.' };
  }

  if (file.size > MAX_ROOM_PHOTO_BYTES) {
    return { error: 'La imagen supera el límite máximo de 5 MB.' };
  }

  const extFallback =
    file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const rawName = file.name?.trim() || `foto.${extFallback}`;
  const safeName =
    rawName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 64) || `foto.${extFallback}`;

  const storagePath = `hab-${validRoomId}/${Date.now()}-${safeName}`;

  try {
    const supabase = await createClient();
    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from(ROOM_PHOTOS_BUCKET)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Error uploading room photo:', uploadError);
      return {
        error:
          'No se pudo subir la foto al almacenamiento. Verifique que el bucket "habitaciones-fotos" exista en Supabase.',
      };
    }

    const { data: publicUrlData } = supabase.storage
      .from(ROOM_PHOTOS_BUCKET)
      .getPublicUrl(storagePath);

    if (!publicUrlData?.publicUrl) {
      return { error: 'Se subió la imagen pero no se pudo obtener la URL pública.' };
    }

    return { url: publicUrlData.publicUrl };
  } catch (err) {
    console.error('Unexpected error uploading room photo:', err);
    return { error: 'Ocurrió un error inesperado al subir la foto.' };
  }
}
