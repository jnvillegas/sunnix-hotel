'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { toUuidOrNull } from '@/lib/utils/uuid';
import type {
  ControlLimpiezaData,
  HabitacionLimpiezaCardData,
  TareaLimpiezaItem,
  PersonalMucamaItem,
  IniciarLimpiezaInput,
  FinalizarLimpiezaInput,
  ReasignarLimpiezaInput,
} from '@/types';
import { revalidatePath } from 'next/cache';

const MOCK_PHOTOS = {
  suite1: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
  suite2: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
  premium1: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
  premium2: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=800&q=80',
  standard1: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80',
  standard2: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80',
};

export async function getControlLimpiezaAction(): Promise<ControlLimpiezaData> {
  let dbRooms: any = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from('habitaciones')
        .select('id, numero, estado, categorias_habitacion ( nombre, tarifa_base_bloque, duracion_bloque_minutos )')
        .order('numero', { ascending: true });
      dbRooms = data;
    } catch {
      // Ignore
    }
  }

  // Lista de personal de mucamas activo
  const personalMucamas: PersonalMucamaItem[] = [
    { id: 'usr-mucama-1', nombre: 'María López', puesto: 'Encargada', disponible: false, habitacionesAsignadas: 1 },
    { id: 'usr-mucama-2', nombre: 'Ana Torres', puesto: 'Mucama', disponible: false, habitacionesAsignadas: 1 },
    { id: 'usr-mucama-3', nombre: 'Sofía Rojas', puesto: 'Mucama', disponible: true, habitacionesAsignadas: 0 },
    { id: 'usr-mucama-4', nombre: 'Lucía Díaz', puesto: 'Mucama', disponible: true, habitacionesAsignadas: 0 },
  ];

  // Real hotel room catalog (HM-3: 26 rooms, 1-29 excluding 13, 17, and 25)
  const defaultHabitaciones: HabitacionLimpiezaCardData[] = [
    {
      id: 'hab-1',
      numero: '1',
      categoria: 'Superior',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.suite1,
      tarifaStr: '$ 16.500 / 1½ h',
    },
    {
      id: 'hab-2',
      numero: '2',
      categoria: 'Superior',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.suite2,
      tarifaStr: '$ 16.500 / 1½ h',
    },
    {
      id: 'hab-3',
      numero: '3',
      categoria: 'Premium',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium1,
      tarifaStr: '$ 20.500 / 1½ h',
    },
    {
      id: 'hab-4',
      numero: '4',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard1,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-5',
      numero: '5',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard2,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-6',
      numero: '6',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard1,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-7',
      numero: '7',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard2,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-8',
      numero: '8',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard1,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-9',
      numero: '9',
      categoria: 'Premium',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium2,
      tarifaStr: '$ 20.500 / 1½ h',
    },
    {
      id: 'hab-10',
      numero: '10',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard2,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-11',
      numero: '11',
      categoria: 'Premium',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium1,
      tarifaStr: '$ 20.500 / 1½ h',
    },
    {
      id: 'hab-12',
      numero: '12',
      categoria: 'Estándar',
      estado: 'OCUPADA',
      fotoUrl: MOCK_PHOTOS.standard2,
      tarifaStr: '$ 13.500 / 1½ h',
      salidaHuesped: '17:30',
    },
    {
      id: 'hab-14',
      numero: '14',
      categoria: 'Swinger',
      estado: 'OCUPADA',
      fotoUrl: MOCK_PHOTOS.premium2,
      tarifaStr: '$ 33.000 / 1½ h',
      salidaHuesped: '18:10',
    },
    {
      id: 'hab-15',
      numero: '15',
      categoria: 'Estándar',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.standard1,
      tarifaStr: '$ 13.500 / 1½ h',
    },
    {
      id: 'hab-16',
      numero: '16',
      categoria: 'Estándar',
      estado: 'LIMPIEZA',
      fotoUrl: MOCK_PHOTOS.standard2,
      tarifaStr: '$ 13.500 / 1½ h',
      salidaHuesped: '11:40',
      inicioLimpieza: '11:47',
      personalNombre: 'María López',
      personalId: 'usr-mucama-1',
      porcentajeAvance: 60,
      tiempoEstimadoMinutos: 20,
      tiempoTranscurridoMinutos: 12,
      observaciones: 'Revisar kiosco y reponer toallas.',
    },
    {
      id: 'hab-18',
      numero: '18',
      categoria: 'Superior',
      estado: 'OCUPADA',
      fotoUrl: MOCK_PHOTOS.suite1,
      tarifaStr: '$ 16.500 / 1½ h',
      salidaHuesped: '19:20',
    },
    {
      id: 'hab-19',
      numero: '19',
      categoria: 'Zen',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium1,
      tarifaStr: '$ 19.000 / 1½ h',
    },
    {
      id: 'hab-20',
      numero: '20',
      categoria: 'Premium',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium2,
      tarifaStr: '$ 20.500 / 1½ h',
    },
    {
      id: 'hab-21',
      numero: '21',
      categoria: 'Temática',
      estado: 'OCUPADA',
      fotoUrl: MOCK_PHOTOS.suite1,
      tarifaStr: '$ 14.500 / 1½ h',
      salidaHuesped: '20:00',
    },
    {
      id: 'hab-22',
      numero: '22',
      categoria: 'Temática',
      estado: 'MANTENIMIENTO',
      fotoUrl: MOCK_PHOTOS.suite2,
      tarifaStr: '$ 14.500 / 1½ h',
    },
    {
      id: 'hab-23',
      numero: '23',
      categoria: 'Temática',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.suite1,
      tarifaStr: '$ 14.500 / 1½ h',
    },
    {
      id: 'hab-24',
      numero: '24',
      categoria: 'Premium',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium1,
      tarifaStr: '$ 20.500 / 1½ h',
    },
    {
      id: 'hab-26',
      numero: '26',
      categoria: 'Zen',
      estado: 'OCUPADA',
      fotoUrl: MOCK_PHOTOS.premium2,
      tarifaStr: '$ 19.000 / 1½ h',
      salidaHuesped: '21:15',
    },
    {
      id: 'hab-27',
      numero: '27',
      categoria: 'Temática',
      estado: 'LIMPIEZA',
      fotoUrl: MOCK_PHOTOS.suite2,
      tarifaStr: '$ 14.500 / 1½ h',
      salidaHuesped: '12:00',
      inicioLimpieza: '12:05',
      personalNombre: 'Ana Torres',
      personalId: 'usr-mucama-2',
      porcentajeAvance: 20,
      tiempoEstimadoMinutos: 25,
      tiempoTranscurridoMinutos: 5,
      observaciones: 'Sanitizar jacuzzi y cambiar ropa blanca.',
    },
    {
      id: 'hab-28',
      numero: '28',
      categoria: 'Temática',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.suite1,
      tarifaStr: '$ 14.500 / 1½ h',
    },
    {
      id: 'hab-29',
      numero: '29',
      categoria: 'Zen',
      estado: 'DISPONIBLE',
      fotoUrl: MOCK_PHOTOS.premium1,
      tarifaStr: '$ 19.000 / 1½ h',
    },
  ];

  // Si hay datos en la BD, enriquecemos o respetamos estados
  let habitaciones = defaultHabitaciones;
  if (dbRooms && dbRooms.length > 0) {
    habitaciones = defaultHabitaciones.map((dh) => {
      const match = dbRooms.find((r: { numero: string; id: string; estado: string }) => r.numero === dh.numero);
      if (match) {
        const catObj = Array.isArray(match.categorias_habitacion)
          ? match.categorias_habitacion[0]
          : match.categorias_habitacion;
        return {
          ...dh,
          id: match.id,
          categoria: catObj?.nombre || dh.categoria,
          estado:
            match.estado === 'LIBRE'
              ? 'DISPONIBLE'
              : match.estado === 'OCUPADA' || match.estado === 'POR_VENCER' || match.estado === 'EN_COBRO'
              ? 'OCUPADA'
              : match.estado === 'LIMPIEZA'
              ? 'LIMPIEZA'
              : 'MANTENIMIENTO',
        };
      }
      return dh;
    });
  }

  habitaciones = [...habitaciones].sort((a, b) => Number(a.numero) - Number(b.numero));

  // Tareas de limpieza (pendientes y en proceso)
  const tareas: TareaLimpiezaItem[] = [
    {
      id: 'tsk-16',
      habitacionId: 'hab-16',
      numero: '16',
      categoria: 'Estándar',
      estado: 'EN_PROCESO',
      horaSalidaHuesped: '11:40',
      horaInicioLimpieza: '11:47',
      tiempoEstimadoMinutos: 20,
      tiempoTranscurridoMinutos: 12,
      personalAsignadoId: 'usr-mucama-1',
      personalAsignadoNombre: 'María López',
      porcentajeAvance: 60,
      observaciones: 'Revisar kiosco y reponer toallas.',
    },
    {
      id: 'tsk-27',
      habitacionId: 'hab-27',
      numero: '27',
      categoria: 'Temática',
      estado: 'EN_PROCESO',
      horaSalidaHuesped: '12:00',
      horaInicioLimpieza: '12:05',
      tiempoEstimadoMinutos: 25,
      tiempoTranscurridoMinutos: 5,
      personalAsignadoId: 'usr-mucama-2',
      personalAsignadoNombre: 'Ana Torres',
      porcentajeAvance: 20,
      observaciones: 'Sanitizar jacuzzi y cambiar ropa blanca.',
    },
    {
      id: 'tsk-18',
      habitacionId: 'hab-18',
      numero: '18',
      categoria: 'Superior',
      estado: 'PENDIENTE',
      horaSalidaHuesped: '13:15',
      horaInicioLimpieza: undefined,
      tiempoEstimadoMinutos: 20,
      tiempoTranscurridoMinutos: 0,
      personalAsignadoId: undefined,
      personalAsignadoNombre: undefined,
      porcentajeAvance: 0,
    },
    {
      id: 'tsk-21',
      habitacionId: 'hab-21',
      numero: '21',
      categoria: 'Temática',
      estado: 'PENDIENTE',
      horaSalidaHuesped: '15:40',
      horaInicioLimpieza: undefined,
      tiempoEstimadoMinutos: 25,
      tiempoTranscurridoMinutos: 0,
      personalAsignadoId: undefined,
      personalAsignadoNombre: undefined,
      porcentajeAvance: 0,
    },
  ];

  // Cálculo de KPIs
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
}

export async function finalizarLimpiezaAction(input: FinalizarLimpiezaInput) {
  const supabase = await createClient();

  try {
    // Si la habitación existe en la base de datos, la actualizamos a LIBRE
    if (!input.habitacionId.startsWith('hab-')) {
      await supabase
        .from('habitaciones')
        .update({ estado: 'LIBRE', updated_at: new Date().toISOString() })
        .eq('id', input.habitacionId);
    } else {
      // Buscar por número
      const numero = input.habitacionId.replace('hab-', '');
      await supabase
        .from('habitaciones')
        .update({ estado: 'LIBRE', updated_at: new Date().toISOString() })
        .eq('numero', numero);
    }

    // Registro de auditoría
    await supabase.from('logs_auditoria').insert({
      accion: 'FINALIZACION_LIMPIEZA',
      tabla_afectada: 'habitaciones',
      registro_id: toUuidOrNull(input.habitacionId),
      detalles: {
        habitacionId: input.habitacionId,
        observaciones: input.observaciones || 'Limpieza finalizada correctamente',
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/dashboard/limpieza');
    revalidatePath('/dashboard');

    return { success: true, message: 'Habitación higienizada y habilitada como DISPONIBLE' };
  } catch (error) {
    console.error('Error al finalizar limpieza:', error);
    return { success: false, error: 'No se pudo registrar la finalización de limpieza' };
  }
}

export async function iniciarLimpiezaAction(input: IniciarLimpiezaInput) {
  const supabase = await createClient();

  try {
    if (!input.habitacionId.startsWith('hab-')) {
      await supabase
        .from('habitaciones')
        .update({ estado: 'LIMPIEZA', updated_at: new Date().toISOString() })
        .eq('id', input.habitacionId);
    } else {
      const numero = input.habitacionId.replace('hab-', '');
      await supabase
        .from('habitaciones')
        .update({ estado: 'LIMPIEZA', updated_at: new Date().toISOString() })
        .eq('numero', numero);
    }

    await supabase.from('logs_auditoria').insert({
      accion: 'INICIO_LIMPIEZA',
      tabla_afectada: 'habitaciones',
      registro_id: toUuidOrNull(input.habitacionId),
      detalles: {
        habitacionId: input.habitacionId,
        personalId: input.personalId,
        tiempoEstimadoMinutos: input.tiempoEstimadoMinutos || 20,
        observaciones: input.observaciones,
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/dashboard/limpieza');
    revalidatePath('/dashboard');

    return { success: true, message: 'Limpieza iniciada con éxito' };
  } catch (error) {
    console.error('Error al iniciar limpieza:', error);
    return { success: false, error: 'No se pudo iniciar la limpieza' };
  }
}

export async function reasignarLimpiezaAction(input: ReasignarLimpiezaInput) {
  const supabase = await createClient();

  try {
    await supabase.from('logs_auditoria').insert({
      accion: 'REASIGNACION_LIMPIEZA',
      tabla_afectada: 'habitaciones',
      registro_id: toUuidOrNull(input.habitacionId),
      detalles: {
        habitacionId: input.habitacionId,
        nuevoPersonalId: input.personalId,
        motivo: input.motivo || 'Reasignación de turno/rotación',
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/dashboard/limpieza');

    return { success: true, message: 'Personal reasignado con éxito' };
  } catch (error) {
    console.error('Error al reasignar limpieza:', error);
    return { success: false, error: 'No se pudo reasignar el personal' };
  }
}
