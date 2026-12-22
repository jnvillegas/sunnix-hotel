'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  DEFAULT_WORK_SHIFT_TIMEZONE,
  WORK_SHIFTS,
  getCurrentShift,
  getShiftById,
  getShiftStatusRelativeTo,
  isWorkShiftId,
} from '@/lib/shifts/workShifts';
import { getHabitacionesOcupadasPasePostaAction } from './caja';
import type {
  CajaPorTurnoData,
  MovimientoCajaItem,
  PasePostaItem,
  RegistrarMovimientoManualInput,
} from '@/types';
import { revalidatePath } from 'next/cache';

interface CajaSesionQueryRow {
  id: string;
  usuario_id: string;
  monto_inicial: number;
  fecha_apertura: string;
  fecha_cierre: string | null;
  estado: 'ABIERTA' | 'CERRADA';
  observaciones: string | null;
  turno?: string | null;
  pase_posta?: unknown;
  perfiles?: { nombre_completo: string } | Array<{ nombre_completo: string }> | null;
}

interface PagoEstadiaQueryRow {
  id: string;
  estadia_id: string;
  metodo: string;
  monto: number;
  created_at: string;
  estadias?:
    | {
        tipo_turno?: string | null;
        duracion_minutos?: number | null;
        habitaciones?: { numero: string } | Array<{ numero: string }> | null;
      }
    | Array<{
        tipo_turno?: string | null;
        duracion_minutos?: number | null;
        habitaciones?: { numero: string } | Array<{ numero: string }> | null;
      }>
    | null;
}

interface EstadiaFinalizadaQueryRow {
  id: string;
  comprobante_emitido?: boolean | null;
  monto_tiempo: number;
  monto_consumos: number;
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    msg.includes('column') ||
    msg.includes('schema cache')
  );
}

function parsePasePosta(raw: unknown): PasePostaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is PasePostaItem =>
      Boolean(item) &&
      typeof item === 'object' &&
      'habitacion_numero' in item &&
      'estadia_id' in item
  );
}

function formatHourInTimeZone(
  isoDate: string | null | undefined,
  timeZone: string = DEFAULT_WORK_SHIFT_TIMEZONE
): string | null {
  if (!isoDate) return null;
  const parsedDate = new Date(isoDate);
  if (Number.isNaN(parsedDate.getTime())) return null;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(parsedDate);

  const rawHour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const rawMinute = parts.find((part) => part.type === 'minute')?.value ?? '00';
  const normalizedHour = String(Number.isNaN(rawHour) ? 0 : rawHour % 24).padStart(2, '0');
  return `${normalizedHour}:${rawMinute.padStart(2, '0')}`;
}

function buildPaymentConcept(
  tipoTurno?: string | null,
  duracionMinutos?: number | null
): string {
  if (tipoTurno === 'PERNOCTE') {
    return 'Estadía pernocte';
  }
  if (typeof duracionMinutos === 'number' && duracionMinutos > 0) {
    if (duracionMinutos % 60 === 0) {
      const horas = duracionMinutos / 60;
      return horas === 1 ? 'Estadía 1 hora' : `Estadía ${horas} horas`;
    }
    return `Estadía ${duracionMinutos} min`;
  }
  return 'Cobro de estadía';
}

async function fetchSessionByStatus(
  supabase: Awaited<ReturnType<typeof createClient>>,
  estado: 'ABIERTA' | 'CERRADA'
): Promise<CajaSesionQueryRow | null> {
  const orderCol = estado === 'ABIERTA' ? 'fecha_apertura' : 'fecha_cierre';

  const fullQuery = await supabase
    .from('cajas_sesion')
    .select(
      `
      id,
      usuario_id,
      monto_inicial,
      fecha_apertura,
      fecha_cierre,
      estado,
      observaciones,
      turno,
      pase_posta,
      perfiles (
        nombre_completo
      )
    `
    )
    .eq('estado', estado)
    .order(orderCol, { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!fullQuery.error) {
    return (fullQuery.data as unknown as CajaSesionQueryRow | null) ?? null;
  }

  if (isMissingColumnError(fullQuery.error)) {
    const fallbackQuery = await supabase
      .from('cajas_sesion')
      .select(
        `
        id,
        usuario_id,
        monto_inicial,
        fecha_apertura,
        fecha_cierre,
        estado,
        observaciones,
        perfiles (
          nombre_completo
        )
      `
      )
      .eq('estado', estado)
      .order(orderCol, { ascending: false })
      .limit(1)
      .maybeSingle();

    return (fallbackQuery.data as unknown as CajaSesionQueryRow | null) ?? null;
  }

  return null;
}

function buildDemoCajaPorTurnoData(turnoId?: string): CajaPorTurnoData {
  const defaultMovimientos: MovimientoCajaItem[] = [
    {
      id: 'mov-1',
      horaStr: '14:32',
      tipo: 'INGRESO',
      concepto: 'Estadía 3 horas',
      habitacionNumero: '12',
      medioPago: 'Efectivo',
      importe: 18000,
      usuarioNombre: 'Lucía Díaz',
    },
    {
      id: 'mov-2',
      horaStr: '15:10',
      tipo: 'INGRESO',
      concepto: 'Estadía 3 horas',
      habitacionNumero: '14',
      medioPago: 'Tarjeta',
      importe: 20000,
      usuarioNombre: 'Lucía Díaz',
    },
    {
      id: 'mov-3',
      horaStr: '15:45',
      tipo: 'INGRESO',
      concepto: 'Consumo kiosco',
      habitacionNumero: '12',
      medioPago: 'Efectivo',
      importe: 3000,
      usuarioNombre: 'Lucía Díaz',
    },
    {
      id: 'mov-4',
      horaStr: '16:20',
      tipo: 'EGRESO',
      concepto: 'Compra insumos limpieza',
      habitacionNumero: undefined,
      medioPago: 'Efectivo',
      importe: 12000,
      usuarioNombre: 'Lucía Díaz',
    },
    {
      id: 'mov-5',
      horaStr: '16:40',
      tipo: 'INGRESO',
      concepto: 'Estadía 3 horas',
      habitacionNumero: '18',
      medioPago: 'Tarjeta',
      importe: 22000,
      usuarioNombre: 'Lucía Díaz',
    },
    {
      id: 'mov-6',
      horaStr: '17:05',
      tipo: 'INGRESO',
      concepto: 'Estadía 1½ horas',
      habitacionNumero: '26',
      medioPago: 'Efectivo',
      importe: 17500,
      usuarioNombre: 'Lucía Díaz',
    },
    {
      id: 'mov-7',
      horaStr: '18:15',
      tipo: 'EGRESO',
      concepto: 'Gastos varios',
      habitacionNumero: undefined,
      medioPago: 'Efectivo',
      importe: 5000,
      usuarioNombre: 'Lucía Díaz',
    },
  ];

  const saldoInicial = 50000;
  const totalIngresos = 191500;
  const totalEgresos = 17000;
  const saldoActual = saldoInicial + totalIngresos - totalEgresos;
  const responsableNombre = 'Lucía Díaz';
  const currentShift = getCurrentShift();
  const turnoActivoId =
    turnoId && isWorkShiftId(turnoId) ? turnoId : currentShift.id;
  const aperturaHora = getShiftById(turnoActivoId).inicio;

  const turnos = WORK_SHIFTS.map((shift) => {
    const estado = getShiftStatusRelativeTo(shift.id, currentShift.id);
    const responsable =
      estado === 'ABIERTO'
        ? responsableNombre
        : estado === 'CERRADO'
          ? 'Ana Torres'
          : '—';

    return {
      id: shift.id,
      nombre: shift.nombre,
      horario: shift.horario,
      estado,
      responsable,
    };
  });

  return {
    turnos,
    turnoActivoId,
    aperturaHora,
    responsableNombre,
    observaciones: 'Sin novedades operativas. Caja cuadrando.',
    saldoInicial,
    totalIngresos,
    totalEgresos,
    saldoActual,
    habitacionesStats: {
      ingresos: 8,
      extensiones: 2,
      salidas: 7,
    },
    movimientos: defaultMovimientos,
    resumenMediosPago: [
      { medio: 'Efectivo', porcentaje: 58, monto: 111000, color: '#10b981' },
      { medio: 'Tarjeta', porcentaje: 42, monto: 80500, color: '#0ea5e9' },
    ],
    resumenConceptos: [
      { concepto: 'Estadías', porcentaje: 72, monto: 138000, color: '#2563eb' },
      { concepto: 'Consumos', porcentaje: 18, monto: 34500, color: '#7c3aed' },
      { concepto: 'Otros ingresos', porcentaje: 10, monto: 18500, color: '#3b82f6' },
    ],
    comprobantesResumen: {
      emitidos: 6,
      totalEstadias: 7,
      porcentaje: 86,
    },
    conciliacionTurno: {
      habitacionesCobradas: 7,
      habitacionesEnCurso: [],
      esTurnoCerrado: false,
    },
  };
}

export async function getCajaPorTurnoAction(turnoId?: string): Promise<CajaPorTurnoData> {
  if (!isSupabaseConfigured()) {
    return buildDemoCajaPorTurnoData(turnoId);
  }

  const supabase = await createClient();
  const currentShift = getCurrentShift();

  let sesion: CajaSesionQueryRow | null = null;
  try {
    sesion = await fetchSessionByStatus(supabase, 'ABIERTA');
    if (!sesion) {
      sesion = await fetchSessionByStatus(supabase, 'CERRADA');
    }
  } catch (err) {
    console.error('Error loading cash register session:', err);
  }

  const perfilObj = sesion?.perfiles
    ? Array.isArray(sesion.perfiles)
      ? sesion.perfiles[0]
      : sesion.perfiles
    : null;

  const responsableNombre =
    perfilObj?.nombre_completo || (sesion ? 'Operador' : 'Sin turno activo');
  const saldoInicial = sesion ? Number(sesion.monto_inicial) || 0 : 0;
  const observaciones = sesion?.observaciones || '';
  const esTurnoCerrado = !sesion || sesion.estado === 'CERRADA';

  const sessionShiftId =
    sesion?.turno && isWorkShiftId(sesion.turno) ? sesion.turno : currentShift.id;
  const turnoActivoId =
    turnoId && isWorkShiftId(turnoId) ? turnoId : sessionShiftId;
  const aperturaHora =
    formatHourInTimeZone(sesion?.fecha_apertura) ?? getShiftById(turnoActivoId).inicio;

  const turnos = WORK_SHIFTS.map((shift) => {
    const baseEstado = getShiftStatusRelativeTo(shift.id, sessionShiftId);
    const estado =
      esTurnoCerrado && shift.id === sessionShiftId ? 'CERRADO' : baseEstado;
    const responsable =
      sesion && shift.id === sessionShiftId ? responsableNombre : '—';

    return {
      id: shift.id,
      nombre: shift.nombre,
      horario: shift.horario,
      estado,
      responsable,
    };
  });

  if (!sesion) {
    const habitacionesEnCurso = await getHabitacionesOcupadasPasePostaAction();
    return {
      turnos,
      turnoActivoId,
      aperturaHora,
      responsableNombre,
      observaciones,
      saldoInicial: 0,
      totalIngresos: 0,
      totalEgresos: 0,
      saldoActual: 0,
      habitacionesStats: {
        ingresos: 0,
        extensiones: 0,
        salidas: 0,
      },
      movimientos: [],
      resumenMediosPago: [
        { medio: 'Efectivo', porcentaje: 0, monto: 0, color: '#10b981' },
        { medio: 'Tarjeta', porcentaje: 0, monto: 0, color: '#0ea5e9' },
      ],
      resumenConceptos: [
        { concepto: 'Estadías', porcentaje: 0, monto: 0, color: '#2563eb' },
        { concepto: 'Consumos', porcentaje: 0, monto: 0, color: '#7c3aed' },
        { concepto: 'Otros ingresos', porcentaje: 0, monto: 0, color: '#3b82f6' },
      ],
      comprobantesResumen: {
        emitidos: 0,
        totalEstadias: 0,
        porcentaje: 0,
      },
      conciliacionTurno: {
        habitacionesCobradas: 0,
        habitacionesEnCurso,
        esTurnoCerrado: true,
      },
    };
  }

  // 1. Load real payments (pagos_estadia) for this cash register session
  let pagosRows: PagoEstadiaQueryRow[] = [];
  try {
    const pagosFull = await supabase
      .from('pagos_estadia')
      .select(
        `
        id,
        estadia_id,
        metodo,
        monto,
        created_at,
        estadias (
          tipo_turno,
          duracion_minutos,
          habitaciones (
            numero
          )
        )
      `
      )
      .eq('caja_sesion_id', sesion.id)
      .order('created_at', { ascending: false });

    if (!pagosFull.error && pagosFull.data) {
      pagosRows = pagosFull.data as unknown as PagoEstadiaQueryRow[];
    } else if (pagosFull.error && isMissingColumnError(pagosFull.error)) {
      const pagosFallback = await supabase
        .from('pagos_estadia')
        .select(
          `
          id,
          estadia_id,
          metodo,
          monto,
          created_at,
          estadias (
            tipo_turno,
            habitaciones (
              numero
            )
          )
        `
        )
        .eq('caja_sesion_id', sesion.id)
        .order('created_at', { ascending: false });

      if (!pagosFallback.error && pagosFallback.data) {
        pagosRows = pagosFallback.data as unknown as PagoEstadiaQueryRow[];
      }
    }
  } catch (err) {
    console.error('Error loading pagos_estadia for shift:', err);
  }

  // 2. Load manual movements registered during this shift from logs_auditoria
  interface TimedMovimiento {
    timestamp: number;
    item: MovimientoCajaItem;
  }

  const timedMovimientos: TimedMovimiento[] = pagosRows.map((pago) => {
    const estadiaObj = pago.estadias
      ? Array.isArray(pago.estadias)
        ? pago.estadias[0]
        : pago.estadias
      : null;
    const habObj = estadiaObj?.habitaciones
      ? Array.isArray(estadiaObj.habitaciones)
        ? estadiaObj.habitaciones[0]
        : estadiaObj.habitaciones
      : null;

    const medioPago: 'Efectivo' | 'Tarjeta' =
      pago.metodo === 'EFECTIVO' ? 'Efectivo' : 'Tarjeta';

    return {
      timestamp: new Date(pago.created_at).getTime() || 0,
      item: {
        id: pago.id,
        horaStr: formatHourInTimeZone(pago.created_at) ?? '--:--',
        tipo: 'INGRESO',
        concepto: buildPaymentConcept(
          estadiaObj?.tipo_turno,
          estadiaObj?.duracion_minutos
        ),
        habitacionNumero: habObj?.numero,
        medioPago,
        importe: Number(pago.monto) || 0,
        usuarioNombre: responsableNombre,
      },
    };
  });

  let manualIngresosTotal = 0;

  try {
    let logsQuery = supabase
      .from('logs_auditoria')
      .select('id, accion, detalles, created_at')
      .in('accion', ['REGISTRO_INGRESO_MANUAL', 'REGISTRO_EGRESO_MANUAL'])
      .gte('created_at', sesion.fecha_apertura)
      .order('created_at', { ascending: false });

    if (sesion.fecha_cierre) {
      logsQuery = logsQuery.lte('created_at', sesion.fecha_cierre);
    }

    const { data: manualLogs } = await logsQuery;

    if (manualLogs && manualLogs.length > 0) {
      for (const log of manualLogs) {
        if (!log.detalles || typeof log.detalles !== 'object' || Array.isArray(log.detalles)) {
          continue;
        }
        const det = log.detalles as Record<string, unknown>;
        const importe = Number(det.importe) || 0;
        if (importe <= 0) continue;

        const tipo: 'INGRESO' | 'EGRESO' =
          log.accion === 'REGISTRO_EGRESO_MANUAL' || det.tipo === 'EGRESO'
            ? 'EGRESO'
            : 'INGRESO';
        const medioPago: 'Efectivo' | 'Tarjeta' =
          det.medioPago === 'Tarjeta' ? 'Tarjeta' : 'Efectivo';

        if (tipo === 'INGRESO') {
          manualIngresosTotal += importe;
        }

        timedMovimientos.push({
          timestamp: new Date(log.created_at).getTime() || 0,
          item: {
            id: log.id,
            horaStr: formatHourInTimeZone(log.created_at) ?? '--:--',
            tipo,
            concepto: String(det.concepto || (tipo === 'INGRESO' ? 'Ingreso manual' : 'Egreso manual')),
            habitacionNumero: det.habitacionNumero ? String(det.habitacionNumero) : undefined,
            medioPago,
            importe,
            usuarioNombre: responsableNombre,
          },
        });
      }
    }
  } catch (err) {
    console.error('Error loading manual shift movements:', err);
  }

  timedMovimientos.sort((a, b) => b.timestamp - a.timestamp);
  const movimientos = timedMovimientos.map((m) => m.item);

  // 3. Load stays checked out in this shift (filtering by checkout_caja_sesion_id with legacy fallback)
  let estadiasFinalizadas: EstadiaFinalizadaQueryRow[] = [];
  try {
    const checkoutQuery = await supabase
      .from('estadias')
      .select('id, comprobante_emitido, monto_tiempo, monto_consumos')
      .eq('estado', 'FINALIZADA')
      .or(
        `checkout_caja_sesion_id.eq.${sesion.id},and(checkout_caja_sesion_id.is.null,caja_sesion_id.eq.${sesion.id})`
      );

    if (!checkoutQuery.error && checkoutQuery.data) {
      estadiasFinalizadas = checkoutQuery.data as unknown as EstadiaFinalizadaQueryRow[];
    } else if (checkoutQuery.error && isMissingColumnError(checkoutQuery.error)) {
      const legacyQuery = await supabase
        .from('estadias')
        .select('id, comprobante_emitido, monto_tiempo, monto_consumos')
        .eq('caja_sesion_id', sesion.id)
        .eq('estado', 'FINALIZADA');

      if (!legacyQuery.error && legacyQuery.data) {
        estadiasFinalizadas = legacyQuery.data as unknown as EstadiaFinalizadaQueryRow[];
      } else if (legacyQuery.error && isMissingColumnError(legacyQuery.error)) {
        const minimalQuery = await supabase
          .from('estadias')
          .select('id, monto_tiempo, monto_consumos')
          .eq('caja_sesion_id', sesion.id)
          .eq('estado', 'FINALIZADA');

        if (!minimalQuery.error && minimalQuery.data) {
          estadiasFinalizadas = minimalQuery.data as unknown as EstadiaFinalizadaQueryRow[];
        }
      }
    }
  } catch (err) {
    console.error('Error loading finalized stays for shift:', err);
  }

  // 4. Count check-ins opened in this shift
  let checkInsCount = 0;
  try {
    const { count } = await supabase
      .from('estadias')
      .select('id', { count: 'exact', head: true })
      .eq('caja_sesion_id', sesion.id);
    checkInsCount = count ?? 0;
  } catch {
    checkInsCount = 0;
  }

  // 5. Compute real totals and summaries
  const totalIngresos = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((sum, m) => sum + m.importe, 0);

  const totalEgresos = movimientos
    .filter((m) => m.tipo === 'EGRESO')
    .reduce((sum, m) => sum + m.importe, 0);

  const saldoActual = saldoInicial + totalIngresos - totalEgresos;

  const efectivoMonto = movimientos
    .filter((m) => m.tipo === 'INGRESO' && m.medioPago === 'Efectivo')
    .reduce((sum, m) => sum + m.importe, 0);

  const tarjetaMonto = movimientos
    .filter((m) => m.tipo === 'INGRESO' && m.medioPago === 'Tarjeta')
    .reduce((sum, m) => sum + m.importe, 0);

  const efectivoPct =
    totalIngresos > 0 ? Math.round((efectivoMonto / totalIngresos) * 100) : 0;
  const tarjetaPct =
    totalIngresos > 0 ? Math.round((tarjetaMonto / totalIngresos) * 100) : 0;

  let montoEstadias = estadiasFinalizadas.reduce(
    (sum, e) => sum + (Number(e.monto_tiempo) || 0),
    0
  );
  const montoConsumos = estadiasFinalizadas.reduce(
    (sum, e) => sum + (Number(e.monto_consumos) || 0),
    0
  );
  const montoOtros = manualIngresosTotal;

  const pagosTotal = pagosRows.reduce((sum, p) => sum + (Number(p.monto) || 0), 0);
  if (montoEstadias === 0 && montoConsumos === 0 && pagosTotal > 0) {
    montoEstadias = pagosTotal;
  }

  const totalConceptos = montoEstadias + montoConsumos + montoOtros;
  const estadiasPct =
    totalConceptos > 0 ? Math.round((montoEstadias / totalConceptos) * 100) : 0;
  const consumosPct =
    totalConceptos > 0 ? Math.round((montoConsumos / totalConceptos) * 100) : 0;
  const otrosPct =
    totalConceptos > 0 ? Math.round((montoOtros / totalConceptos) * 100) : 0;

  const totalEstadiasComprobantes = estadiasFinalizadas.length;
  const emitidosCount = estadiasFinalizadas.filter(
    (e) => e.comprobante_emitido === true
  ).length;
  const comprobantesResumen = {
    emitidos: emitidosCount,
    totalEstadias: totalEstadiasComprobantes,
    porcentaje:
      totalEstadiasComprobantes > 0
        ? Math.round((emitidosCount / totalEstadiasComprobantes) * 100)
        : 0,
  };

  // 6. Build Shift Handover / Conciliación del Turno summary
  const habitacionesEnCurso: PasePostaItem[] =
    sesion.estado === 'CERRADA'
      ? parsePasePosta(sesion.pase_posta)
      : await getHabitacionesOcupadasPasePostaAction();

  return {
    turnos,
    turnoActivoId,
    aperturaHora,
    responsableNombre,
    observaciones,
    saldoInicial,
    totalIngresos,
    totalEgresos,
    saldoActual,
    habitacionesStats: {
      ingresos: checkInsCount,
      extensiones: 0,
      salidas: estadiasFinalizadas.length,
    },
    movimientos,
    resumenMediosPago: [
      { medio: 'Efectivo', porcentaje: efectivoPct, monto: efectivoMonto, color: '#10b981' },
      { medio: 'Tarjeta', porcentaje: tarjetaPct, monto: tarjetaMonto, color: '#0ea5e9' },
    ],
    resumenConceptos: [
      { concepto: 'Estadías', porcentaje: estadiasPct, monto: montoEstadias, color: '#2563eb' },
      { concepto: 'Consumos', porcentaje: consumosPct, monto: montoConsumos, color: '#7c3aed' },
      { concepto: 'Otros ingresos', porcentaje: otrosPct, monto: montoOtros, color: '#3b82f6' },
    ],
    comprobantesResumen,
    conciliacionTurno: {
      habitacionesCobradas: estadiasFinalizadas.length,
      habitacionesEnCurso,
      esTurnoCerrado,
    },
  };
}

export async function registrarMovimientoManualAction(
  input: RegistrarMovimientoManualInput
) {
  const supabase = await createClient();

  try {
    await supabase.from('logs_auditoria').insert({
      accion:
        input.tipo === 'INGRESO'
          ? 'REGISTRO_INGRESO_MANUAL'
          : 'REGISTRO_EGRESO_MANUAL',
      tabla_afectada: 'cajas_sesion',
      detalles: {
        tipo: input.tipo,
        concepto: input.concepto,
        habitacionNumero: input.habitacionNumero,
        medioPago: input.medioPago,
        importe: input.importe,
        observaciones: input.observaciones,
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/dashboard/caja');

    return {
      success: true,
      message: `${input.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} de $ ${input.importe.toLocaleString('es-AR')} registrado correctamente`,
    };
  } catch (error) {
    console.error('Error al registrar movimiento manual:', error);
    return { success: false, error: 'No se pudo registrar el movimiento' };
  }
}
