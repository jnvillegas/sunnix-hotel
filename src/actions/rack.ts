'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { HabitacionCardData, EsquemaTarifa } from '@/types';

/**
 * Obtiene todas las habitaciones con su categoría y estadía activa si existe.
 */
export async function getHabitacionesRack(): Promise<HabitacionCardData[]> {
  if (!isSupabaseConfigured()) {
    return getDemoHabitaciones();
  }

  try {
    const supabase = await createClient();

    // Consultar habitaciones con su categoría
    const { data: habitaciones, error: habError } = await supabase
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
      .order('numero', { ascending: true });

    if (habError || !habitaciones || habitaciones.length === 0) {
      return getDemoHabitaciones();
    }

    // Consultar estadías activas (resiliente si duracion_minutos / esquema_tarifa aún no existen)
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

    const fullEstadias = await supabase
      .from('estadias')
      .select(
        'id, habitacion_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, duracion_minutos, esquema_tarifa'
      )
      .eq('estado', 'ACTIVA');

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
  } catch {
    return getDemoHabitaciones();
  }
}

/**
 * Real hotel room catalog (HM-3: 26 rooms across 6 categories:
 * Estándar, Temática, Superior, Zen, Premium, Swinger;
 * excluding non-existent rooms 13, 17, and 25).
 */
function getDemoHabitaciones(): HabitacionCardData[] {
  const now = Date.now();

  return [
    {
      id: 'hab-1',
      numero: '1',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-superior', nombre: 'Superior' },
      estadia_activa: null,
    },
    {
      id: 'hab-2',
      numero: '2',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-superior', nombre: 'Superior' },
      estadia_activa: null,
    },
    {
      id: 'hab-3',
      numero: '3',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-premium', nombre: 'Premium' },
      estadia_activa: null,
    },
    {
      id: 'hab-4',
      numero: '4',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-5',
      numero: '5',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-6',
      numero: '6',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-7',
      numero: '7',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-8',
      numero: '8',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-9',
      numero: '9',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-premium', nombre: 'Premium' },
      estadia_activa: null,
    },
    {
      id: 'hab-10',
      numero: '10',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-11',
      numero: '11',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-premium', nombre: 'Premium' },
      estadia_activa: null,
    },
    {
      id: 'hab-12',
      numero: '12',
      estado_actual: 'OCUPADA',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: {
        id: 'est-12',
        fecha_ingreso: new Date(now - 45 * 60 * 1000).toISOString(),
        fecha_vencimiento_estimada: new Date(now + 45 * 60 * 1000).toISOString(),
        es_pernocte: false,
        patente_vehiculo: 'AF 892 PL',
        monto_tiempo: 13500,
        monto_consumos: 3000,
        duracion_minutos: 90,
        esquema_tarifa: 'L_J',
      },
    },
    {
      id: 'hab-14',
      numero: '14',
      estado_actual: 'POR_VENCER',
      categoria: { id: 'cat-swinger', nombre: 'Swinger' },
      estadia_activa: {
        id: 'est-14',
        fecha_ingreso: new Date(now - 78 * 60 * 1000).toISOString(),
        fecha_vencimiento_estimada: new Date(now + 12 * 60 * 1000).toISOString(),
        es_pernocte: false,
        patente_vehiculo: 'AB 123 CD',
        monto_tiempo: 33000,
        monto_consumos: 5000,
        duracion_minutos: 90,
        esquema_tarifa: 'SWINGER_2P',
      },
    },
    {
      id: 'hab-15',
      numero: '15',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-16',
      numero: '16',
      estado_actual: 'LIMPIEZA',
      categoria: { id: 'cat-estandar', nombre: 'Estándar' },
      estadia_activa: null,
    },
    {
      id: 'hab-18',
      numero: '18',
      estado_actual: 'EN_COBRO',
      categoria: { id: 'cat-superior', nombre: 'Superior' },
      estadia_activa: {
        id: 'est-18',
        fecha_ingreso: new Date(now - 180 * 60 * 1000).toISOString(),
        fecha_vencimiento_estimada: new Date(now - 2 * 60 * 1000).toISOString(),
        es_pernocte: false,
        patente_vehiculo: 'AD 456 EF',
        monto_tiempo: 26000,
        monto_consumos: 3500,
        duracion_minutos: 180,
        esquema_tarifa: 'L_J',
      },
    },
    {
      id: 'hab-19',
      numero: '19',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-zen', nombre: 'Zen' },
      estadia_activa: null,
    },
    {
      id: 'hab-20',
      numero: '20',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-premium', nombre: 'Premium' },
      estadia_activa: null,
    },
    {
      id: 'hab-21',
      numero: '21',
      estado_actual: 'OCUPADA',
      categoria: { id: 'cat-tematica', nombre: 'Temática' },
      estadia_activa: {
        id: 'est-21',
        fecha_ingreso: new Date(now - 60 * 60 * 1000).toISOString(),
        fecha_vencimiento_estimada: new Date(now + 120 * 60 * 1000).toISOString(),
        es_pernocte: false,
        patente_vehiculo: 'AG 901 ZW',
        monto_tiempo: 23000,
        monto_consumos: 0,
        duracion_minutos: 180,
        esquema_tarifa: 'L_J',
      },
    },
    {
      id: 'hab-22',
      numero: '22',
      estado_actual: 'MANTENIMIENTO',
      categoria: { id: 'cat-tematica', nombre: 'Temática' },
      estadia_activa: null,
    },
    {
      id: 'hab-23',
      numero: '23',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-tematica', nombre: 'Temática' },
      estadia_activa: null,
    },
    {
      id: 'hab-24',
      numero: '24',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-premium', nombre: 'Premium' },
      estadia_activa: null,
    },
    {
      id: 'hab-26',
      numero: '26',
      estado_actual: 'OCUPADA',
      categoria: { id: 'cat-zen', nombre: 'Zen' },
      estadia_activa: {
        id: 'est-26',
        fecha_ingreso: new Date(now - 35 * 60 * 1000).toISOString(),
        fecha_vencimiento_estimada: new Date(now + 55 * 60 * 1000).toISOString(),
        es_pernocte: false,
        patente_vehiculo: null,
        monto_tiempo: 19000,
        monto_consumos: 3500,
        duracion_minutos: 90,
        esquema_tarifa: 'L_J',
      },
    },
    {
      id: 'hab-27',
      numero: '27',
      estado_actual: 'LIMPIEZA',
      categoria: { id: 'cat-tematica', nombre: 'Temática' },
      estadia_activa: null,
    },
    {
      id: 'hab-28',
      numero: '28',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-tematica', nombre: 'Temática' },
      estadia_activa: null,
    },
    {
      id: 'hab-29',
      numero: '29',
      estado_actual: 'LIBRE',
      categoria: { id: 'cat-zen', nombre: 'Zen' },
      estadia_activa: null,
    },
  ];
}
