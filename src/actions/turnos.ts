'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { getConfiguracionAction } from '@/actions/configuracion';
import { reservaSchema } from '@/lib/validation/schemas';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { toUuidOrNull } from '@/lib/utils/uuid';
import type {
  EstadoSesionOperativa,
  TurnosPageData,
  ReservaTurnoItem,
  NuevaReservaInput,
} from '@/types';
import { revalidatePath } from 'next/cache';

const DEFAULT_SUITE_PHOTO =
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';

function mapTipoTurnoToDb(tipo: NuevaReservaInput['tipoTurno']): 'TURNO_BASE' | 'PERNOCTE' {
  return tipo === 'PERNOCTE' ? 'PERNOCTE' : 'TURNO_BASE';
}

function mapDurationMinutes(tipo: NuevaReservaInput['tipoTurno'], provided?: number): number {
  if (typeof provided === 'number' && provided > 0) return provided;
  if (tipo === 'PERNOCTE') return 540;
  if (tipo === 'TURNO_3H') return 180;
  return 120;
}

function formatTimeParts(isoDate: string): { fecha: string; hora: string } {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { fecha: '', hora: '--:--' };
  }
  const fecha = parsed.toLocaleDateString('en-CA', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  });
  const hora = parsed.toLocaleTimeString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return { fecha, hora };
}

export async function getTurnosReservasAction(): Promise<TurnosPageData> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();

    const [{ data: habitaciones }, { data: estadiasActivas }, { data: reservasRows }] =
      await Promise.all([
        supabase.from('habitaciones').select('id, estado'),
        supabase.from('estadias').select('id, tipo_turno').eq('estado', 'ACTIVA'),
        supabase
          .from('reservas_turno')
          .select(`
            id,
            habitacion_id,
            tipo_turno,
            fecha_inicio,
            duracion_minutos,
            estado,
            monto_sena,
            observaciones,
            habitaciones (
              numero,
              categorias_habitacion (
                nombre
              )
            )
          `)
          .order('fecha_inicio', { ascending: false })
          .limit(100),
      ]);

    const totalHabs = habitaciones?.length ?? 0;
    const libres = (habitaciones || []).filter((h) => h.estado === 'LIBRE').length;
    const disponibilidadPorcentaje =
      totalHabs > 0 ? Math.round((libres / totalHabs) * 100) : 0;
    const pernoctesActivos = (estadiasActivas || []).filter(
      (e) => e.tipo_turno === 'PERNOCTE'
    ).length;

    const reservas: ReservaTurnoItem[] = (reservasRows || []).map((row) => {
      const habObj = Array.isArray(row.habitaciones)
        ? row.habitaciones[0]
        : row.habitaciones;
      const catObj = habObj?.categorias_habitacion
        ? Array.isArray(habObj.categorias_habitacion)
          ? habObj.categorias_habitacion[0]
          : habObj.categorias_habitacion
        : null;

      const startParts = formatTimeParts(row.fecha_inicio);
      const endMs =
        new Date(row.fecha_inicio).getTime() + (row.duracion_minutos || 120) * 60 * 1000;
      const endParts = formatTimeParts(new Date(endMs).toISOString());

      const tipoTurnoUi: ReservaTurnoItem['tipoTurno'] =
        row.tipo_turno === 'PERNOCTE'
          ? 'PERNOCTE'
          : row.duracion_minutos >= 180
            ? 'TURNO_3H'
            : 'TURNO_2H';

      const estadoUi: ReservaTurnoItem['estado'] =
        row.estado === 'CANCELADA'
          ? 'CANCELADA'
          : row.estado === 'COMPLETADA'
            ? 'COMPLETADA'
            : 'CONFIRMADA';

      return {
        id: row.id,
        habitacionId: row.habitacion_id || '',
        habitacionNumero: habObj?.numero || '—',
        categoria: catObj?.nombre || 'Estándar',
        fotoUrl: DEFAULT_SUITE_PHOTO,
        huespedNombre: 'Reserva Anónima',
        telefono: '—',
        tipoTurno: tipoTurnoUi,
        fecha: startParts.fecha,
        horarioInicio: startParts.hora,
        horarioFin: endParts.hora,
        montoTotal: Number(row.monto_sena) || 0,
        montoSena: Number(row.monto_sena) || 0,
        estado: estadoUi,
        observaciones: row.observaciones || undefined,
      };
    });

    const todayStr = new Date().toLocaleDateString('en-CA', {
      timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    });
    const reservasHoy = reservas.filter(
      (r) => r.fecha === todayStr && r.estado !== 'CANCELADA'
    ).length;
    const enEspera = reservas.filter((r) => r.estado === 'CONFIRMADA').length;

    return {
      kpis: {
        reservasHoy,
        pernoctesActivos,
        enEspera,
        disponibilidadPorcentaje,
      },
      reservas,
    };
  } catch (err) {
    console.error('Error loading shifts and reservations:', err);
    return {
      kpis: {
        reservasHoy: 0,
        pernoctesActivos: 0,
        enEspera: 0,
        disponibilidadPorcentaje: 0,
      },
      reservas: [],
    };
  }
}

export async function crearReservaAction(input: NuevaReservaInput) {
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

  const parsed = reservaSchema.safeParse({
    ...input,
    habitacionId: toUuidOrNull(input.habitacionId) ?? undefined,
    montoTotal: Number(input.montoTotal),
    montoSena: Number(input.montoSena),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Datos de reserva inválidos.',
    };
  }

  try {
    const config = await getConfiguracionAction();
    const strictAnon = config.seguridad.anonimatoHuespedEstricto;

    const fechaInicioIso = new Date(
      `${parsed.data.fecha}T${parsed.data.horarioInicio}:00-03:00`
    ).toISOString();
    const duracionMinutos = mapDurationMinutes(
      parsed.data.tipoTurno,
      parsed.data.duracionMinutos
    );

    // Respect anonimatoHuespedEstricto: never persist guest PII when strict anonymity is enabled
    const observacionesFinal = strictAnon
      ? parsed.data.observaciones || null
      : [
          parsed.data.observaciones,
          parsed.data.huespedNombre ? `Ref: ${parsed.data.huespedNombre}` : null,
        ]
          .filter(Boolean)
          .join(' · ') || null;

    const supabase = await createClient();
    const { data: inserted, error } = await supabase
      .from('reservas_turno')
      .insert({
        habitacion_id: parsed.data.habitacionId ?? null,
        usuario_id: sesion.usuario.id,
        tipo_turno: mapTipoTurnoToDb(parsed.data.tipoTurno),
        fecha_inicio: fechaInicioIso,
        duracion_minutos: duracionMinutos,
        estado: 'CONFIRMADA',
        monto_sena: parsed.data.montoSena,
        observaciones: observacionesFinal,
      })
      .select('id')
      .single();

    if (error || !inserted) {
      console.error('Error creating reservation:', error);
      return { success: false, error: 'No se pudo guardar la reserva.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'CREACION_RESERVA_TURNO',
      tabla_afectada: 'reservas_turno',
      registro_id: inserted.id,
      detalles: {
        habitacionId: parsed.data.habitacionId ?? null,
        tipoTurno: parsed.data.tipoTurno,
        fechaInicio: fechaInicioIso,
        duracionMinutos,
        montoSena: parsed.data.montoSena,
        anonimatoEstricto: strictAnon,
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/turnos');
    revalidatePath('/dashboard');

    return { success: true, message: 'Reserva registrada exitosamente' };
  } catch (error) {
    console.error('Error creating reservation:', error);
    return { success: false, error: 'No se pudo guardar la reserva.' };
  }
}

export async function cancelarReservaAction(reservaId: string, motivo: string) {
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

  const validId = toUuidOrNull(reservaId);
  if (!validId) {
    return { success: false, error: 'Identificador de reserva inválido.' };
  }

  const cleanMotivo = String(motivo ?? '').trim().slice(0, 300);
  if (cleanMotivo.length < 3) {
    return { success: false, error: 'Debe indicar un motivo de cancelación.' };
  }

  const supabase = await createClient();

  try {
    const { error } = await supabase
      .from('reservas_turno')
      .update({
        estado: 'CANCELADA',
        observaciones: `Cancelada: ${cleanMotivo}`,
      })
      .eq('id', validId);

    if (error) {
      console.error('Error cancelling reservation:', error);
      return { success: false, error: 'No se pudo cancelar la reserva.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'CANCELACION_RESERVA',
      tabla_afectada: 'reservas_turno',
      registro_id: validId,
      detalles: {
        reservaId: validId,
        motivo: cleanMotivo,
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/turnos');

    return { success: true, message: 'Reserva cancelada' };
  } catch (error) {
    console.error('Error cancelling reservation:', error);
    return { success: false, error: 'No se pudo cancelar la reserva.' };
  }
}
