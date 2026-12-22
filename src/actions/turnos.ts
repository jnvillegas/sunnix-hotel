'use server';

import { createClient } from '@/lib/supabase/server';
import { toUuidOrNull } from '@/lib/utils/uuid';
import type {
  TurnosPageData,
  ReservaTurnoItem,
  NuevaReservaInput,
} from '@/types';
import { revalidatePath } from 'next/cache';

const SUITE_PHOTOS = {
  suite1: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
  suite2: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
  premium1: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
  premium2: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=800&q=80',
  standard1: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80',
};

export async function getTurnosReservasAction(): Promise<TurnosPageData> {
  const defaultReservas: ReservaTurnoItem[] = [
    {
      id: 'res-14',
      habitacionId: 'hab-14',
      habitacionNumero: '14',
      categoria: 'Temática',
      fotoUrl: SUITE_PHOTOS.suite1,
      huespedNombre: 'Sofía Martínez',
      telefono: '+54 9 11 4521-8900',
      patenteVehiculo: 'AA-123-BB',
      tipoTurno: 'TURNO_3H',
      fecha: '2026-10-22',
      horarioInicio: '15:00',
      horarioFin: '18:00',
      montoTotal: 20000,
      montoSena: 10000,
      estado: 'CONFIRMADA',
      observaciones: 'Decoración con pétalos y bebida fría.',
    },
    {
      id: 'res-26',
      habitacionId: 'hab-26',
      habitacionNumero: '26',
      categoria: 'Premium',
      fotoUrl: SUITE_PHOTOS.premium1,
      huespedNombre: 'Lucas Gómez',
      telefono: '+54 9 11 6398-1245',
      patenteVehiculo: 'AF-456-CC',
      tipoTurno: 'PERNOCTE',
      fecha: '2026-10-22',
      horarioInicio: '22:00',
      horarioFin: '12:00',
      montoTotal: 55000,
      montoSena: 30000,
      estado: 'CONFIRMADA',
      observaciones: 'Pernocte completo. Ingreso nocturno discreto.',
    },
    {
      id: 'res-18',
      habitacionId: 'hab-18',
      habitacionNumero: '18',
      categoria: 'Superior',
      fotoUrl: SUITE_PHOTOS.suite2,
      huespedNombre: 'Camila Benítez',
      telefono: '+54 9 11 5567-9012',
      patenteVehiculo: 'AE-789-DD',
      tipoTurno: 'TURNO_2H',
      fecha: '2026-10-22',
      horarioInicio: '18:30',
      horarioFin: '20:30',
      montoTotal: 13500,
      montoSena: 5000,
      estado: 'CONFIRMADA',
    },
    {
      id: 'res-21',
      habitacionId: 'hab-21',
      habitacionNumero: '21',
      categoria: 'Zen',
      fotoUrl: SUITE_PHOTOS.suite1,
      huespedNombre: 'Juan Pablo Navarro',
      telefono: '+54 9 11 7890-3412',
      patenteVehiculo: 'AB-654-GG',
      tipoTurno: 'TURNO_3H',
      fecha: '2026-10-22',
      horarioInicio: '20:00',
      horarioFin: '23:00',
      montoTotal: 24000,
      montoSena: 24000,
      estado: 'EN_CURSO',
    },
    {
      id: 'res-28',
      habitacionId: 'hab-28',
      habitacionNumero: '28',
      categoria: 'Premium',
      fotoUrl: SUITE_PHOTOS.premium2,
      huespedNombre: 'Valeria Castro',
      telefono: '+54 9 11 3412-8877',
      patenteVehiculo: 'AC-987-FF',
      tipoTurno: 'PERNOCTE',
      fecha: '2026-10-22',
      horarioInicio: '23:00',
      horarioFin: '11:00',
      montoTotal: 55000,
      montoSena: 25000,
      estado: 'CONFIRMADA',
    },
    {
      id: 'res-11',
      habitacionId: 'hab-11',
      habitacionNumero: '11',
      categoria: 'Estándar',
      fotoUrl: SUITE_PHOTOS.standard1,
      huespedNombre: 'Martín Rossi',
      telefono: '+54 9 11 9988-2211',
      patenteVehiculo: 'AD-321-EE',
      tipoTurno: 'TURNO_2H',
      fecha: '2026-10-22',
      horarioInicio: '12:00',
      horarioFin: '14:00',
      montoTotal: 11000,
      montoSena: 11000,
      estado: 'COMPLETADA',
    },
  ];

  return {
    kpis: {
      reservasHoy: 6,
      pernoctesActivos: 3,
      enEspera: 2,
      disponibilidadPorcentaje: 85,
    },
    reservas: defaultReservas,
  };
}

export async function crearReservaAction(input: NuevaReservaInput) {
  const supabase = await createClient();

  try {
    await supabase.from('logs_auditoria').insert({
      accion: 'CREACION_RESERVA_TURNO',
      tabla_afectada: 'habitaciones',
      registro_id: toUuidOrNull(input.habitacionId),
      detalles: {
        ...input,
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/dashboard/turnos');
    revalidatePath('/dashboard');

    return { success: true, message: 'Reserva registrada exitosamente' };
  } catch (error) {
    console.error('Error al crear reserva:', error);
    return { success: false, error: 'No se pudo guardar la reserva' };
  }
}

export async function cancelarReservaAction(reservaId: string, motivo: string) {
  const supabase = await createClient();

  try {
    await supabase.from('logs_auditoria').insert({
      accion: 'CANCELACION_RESERVA',
      tabla_afectada: 'habitaciones',
      registro_id: toUuidOrNull(reservaId),
      detalles: {
        reservaId,
        motivo,
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/dashboard/turnos');

    return { success: true, message: 'Reserva cancelada' };
  } catch (error) {
    console.error('Error al cancelar reserva:', error);
    return { success: false, error: 'No se pudo cancelar la reserva' };
  }
}
