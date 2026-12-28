'use server';

import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { requireOperatorSession } from '@/lib/auth/sessionGuard';
import type { HabitacionCardData, EsquemaTarifa } from '@/types';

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
