'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { getConfiguracionAction } from '@/actions/configuracion';
import {
  actualizarSaldoInicialSchema,
  editarMovimientoCajaSchema,
  movimientoCajaSchema,
} from '@/lib/validation/schemas';
import { toUuidOrNull } from '@/lib/utils/uuid';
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
  CierreCajaPdfResumen,
  ComprobanteMovimientoItem,
  EditarMovimientoManualInput,
  EstadoSesionOperativa,
  MovimientoCajaItem,
  PasePostaItem,
  RegistrarMovimientoManualInput,
} from '@/types';
import { revalidatePath } from 'next/cache';

interface CajaSesionQueryRow {
  id: string;
  usuario_id: string;
  monto_inicial: number;
  monto_declarado_efectivo?: number | null;
  saldo_proximo_turno?: number | null;
  total_vouchers_tarjetas?: number | null;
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

const hourFormattersByTimeZone = new Map<string, Intl.DateTimeFormat>();

function getHourFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = hourFormattersByTimeZone.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    hourFormattersByTimeZone.set(timeZone, formatter);
  }
  return formatter;
}

function formatHourInTimeZone(
  isoDate: string | null | undefined,
  timeZone: string = DEFAULT_WORK_SHIFT_TIMEZONE
): string | null {
  if (!isoDate) return null;
  const parsedDate = new Date(isoDate);
  if (Number.isNaN(parsedDate.getTime())) return null;

  const parts = getHourFormatter(timeZone).formatToParts(parsedDate);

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
  estado: 'ABIERTA' | 'CERRADA',
  scopedUserId?: string
): Promise<CajaSesionQueryRow | null> {
  const orderCol = estado === 'ABIERTA' ? 'fecha_apertura' : 'fecha_cierre';

  // Never select total_sistema_efectivo / diferencia_efectivo (column-level REVOKE SELECT)
  const selectTiers = [
    `
      id,
      usuario_id,
      monto_inicial,
      monto_declarado_efectivo,
      saldo_proximo_turno,
      total_vouchers_tarjetas,
      fecha_apertura,
      fecha_cierre,
      estado,
      observaciones,
      turno,
      pase_posta,
      perfiles (
        nombre_completo
      )
    `,
    `
      id,
      usuario_id,
      monto_inicial,
      monto_declarado_efectivo,
      fecha_apertura,
      fecha_cierre,
      estado,
      observaciones,
      turno,
      pase_posta,
      perfiles (
        nombre_completo
      )
    `,
    `
      id,
      usuario_id,
      monto_inicial,
      monto_declarado_efectivo,
      fecha_apertura,
      fecha_cierre,
      estado,
      observaciones,
      perfiles (
        nombre_completo
      )
    `,
  ];

  for (const selectColumns of selectTiers) {
    let query = supabase
      .from('cajas_sesion')
      .select(selectColumns)
      .eq('estado', estado);

    if (scopedUserId) {
      query = query.eq('usuario_id', scopedUserId);
    }

    const result = await query
      .order(orderCol, { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!result.error) {
      return (result.data as unknown as CajaSesionQueryRow | null) ?? null;
    }

    if (!isMissingColumnError(result.error)) {
      return null;
    }
  }

  return null;
}

export async function getCajaPorTurnoAction(turnoId?: string): Promise<CajaPorTurnoData> {
  const operatorSession = await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  const supabase = await createClient();
  const currentShift = getCurrentShift();
  const scopedUserId =
    operatorSession.usuario.rol === 'RECEPCIONISTA'
      ? operatorSession.usuario.id
      : undefined;

  const [config, openSesion] = await Promise.all([
    getConfiguracionAction(),
    fetchSessionByStatus(supabase, 'ABIERTA', scopedUserId).catch((err) => {
      console.error('Error loading open cash register session:', err);
      return null;
    }),
  ]);

  const ocultarArqueoCiego =
    config.seguridad.modoArqueoCiego && operatorSession.usuario.rol !== 'ADMIN';
  const esAdmin = operatorSession.usuario.rol === 'ADMIN';

  let sesion: CajaSesionQueryRow | null = openSesion;
  if (!sesion) {
    try {
      sesion = await fetchSessionByStatus(supabase, 'CERRADA', scopedUserId);
    } catch (err) {
      console.error('Error loading closed cash register session:', err);
    }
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
      cajaSesionId: null,
      esCajaAbierta: false,
      esCajaCerrada: false,
      esAdmin,
      puedeEditarMovimientos: false,
      puedeEditarObservaciones: false,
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
      modoArqueoCiegoOculto: ocultarArqueoCiego,
    };
  }

  const sesionId = sesion.id;
  const safeSesionId = toUuidOrNull(sesionId);

  const fetchPagos = async (): Promise<PagoEstadiaQueryRow[]> => {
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
        .eq('caja_sesion_id', sesionId)
        .order('created_at', { ascending: false });

      if (!pagosFull.error && pagosFull.data) {
        return pagosFull.data as unknown as PagoEstadiaQueryRow[];
      }

      if (pagosFull.error && isMissingColumnError(pagosFull.error)) {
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
          .eq('caja_sesion_id', sesionId)
          .order('created_at', { ascending: false });

        if (!pagosFallback.error && pagosFallback.data) {
          return pagosFallback.data as unknown as PagoEstadiaQueryRow[];
        }
      }
    } catch (err) {
      console.error('Error loading pagos_estadia for shift:', err);
    }
    return [];
  };

  const fetchMovimientos = async () => {
    try {
      const { data: movRows } = await supabase
        .from('movimientos_caja')
        .select(
          'id, tipo, concepto, metodo_pago, monto, comprobante_numero, es_extraordinario, usuario_id, created_at'
        )
        .eq('caja_sesion_id', sesionId)
        .order('created_at', { ascending: false });
      return movRows || [];
    } catch (err) {
      console.error('Error loading movimientos_caja for shift:', err);
      return [];
    }
  };

  const fetchEstadiasFinalizadas = async (): Promise<EstadiaFinalizadaQueryRow[]> => {
    if (!safeSesionId) return [];
    try {
      const checkoutQuery = await supabase
        .from('estadias')
        .select('id, comprobante_emitido, monto_tiempo, monto_consumos')
        .eq('estado', 'FINALIZADA')
        .or(
          `checkout_caja_sesion_id.eq.${safeSesionId},and(checkout_caja_sesion_id.is.null,caja_sesion_id.eq.${safeSesionId})`
        );

      if (!checkoutQuery.error && checkoutQuery.data) {
        return checkoutQuery.data as unknown as EstadiaFinalizadaQueryRow[];
      }

      if (checkoutQuery.error && isMissingColumnError(checkoutQuery.error)) {
        const legacyQuery = await supabase
          .from('estadias')
          .select('id, comprobante_emitido, monto_tiempo, monto_consumos')
          .eq('caja_sesion_id', safeSesionId)
          .eq('estado', 'FINALIZADA');

        if (!legacyQuery.error && legacyQuery.data) {
          return legacyQuery.data as unknown as EstadiaFinalizadaQueryRow[];
        }
      }
    } catch (err) {
      console.error('Error loading finalized stays for shift:', err);
    }
    return [];
  };

  const fetchCheckInsCount = async (): Promise<number> => {
    try {
      const { count } = await supabase
        .from('estadias')
        .select('id', { count: 'exact', head: true })
        .eq('caja_sesion_id', sesionId);
      return count ?? 0;
    } catch {
      return 0;
    }
  };

  const [
    pagosRows,
    movRows,
    estadiasFinalizadas,
    checkInsCount,
    habitacionesEnCurso,
  ] = await Promise.all([
    fetchPagos(),
    fetchMovimientos(),
    fetchEstadiasFinalizadas(),
    fetchCheckInsCount(),
    sesion.estado === 'CERRADA'
      ? Promise.resolve(parsePasePosta(sesion.pase_posta))
      : getHabitacionesOcupadasPasePostaAction(),
  ]);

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
        esManual: false,
      },
    };
  });

  let manualIngresosTotal = 0;

  for (const mov of movRows) {
    const importe = Number(mov.monto) || 0;
    if (importe <= 0) continue;

    const tipo: 'INGRESO' | 'EGRESO' = mov.tipo === 'EGRESO' ? 'EGRESO' : 'INGRESO';
    const medioPago: 'Efectivo' | 'Tarjeta' =
      mov.metodo_pago === 'EFECTIVO' ? 'Efectivo' : 'Tarjeta';

    if (tipo === 'INGRESO') {
      manualIngresosTotal += importe;
    }

    timedMovimientos.push({
      timestamp: new Date(mov.created_at).getTime() || 0,
      item: {
        id: mov.id,
        horaStr: formatHourInTimeZone(mov.created_at) ?? '--:--',
        tipo,
        concepto: mov.concepto,
        medioPago,
        importe,
        usuarioNombre: responsableNombre,
        esManual: esAdmin || (!mov.es_extraordinario && mov.usuario_id === operatorSession.usuario.id),
        observaciones: mov.comprobante_numero || undefined,
      },
    });
  }

  timedMovimientos.sort((a, b) => b.timestamp - a.timestamp);
  const movimientos = timedMovimientos.map((m) => m.item);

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

  const egresosEfectivoMonto = movimientos
    .filter((m) => m.tipo === 'EGRESO' && m.medioPago === 'Efectivo')
    .reduce((sum, m) => sum + m.importe, 0);

  const tarjetaMonto = movimientos
    .filter((m) => m.tipo === 'INGRESO' && m.medioPago === 'Tarjeta')
    .reduce((sum, m) => sum + m.importe, 0);

  const egresosTarjetaMonto = movimientos
    .filter((m) => m.tipo === 'EGRESO' && m.medioPago === 'Tarjeta')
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

  const movimientosSalida = ocultarArqueoCiego
    ? movimientos.map((m) => ({ ...m, importe: 0 }))
    : movimientos;

  const puedeEditarObservaciones =
    sesion.estado === 'ABIERTA' &&
    (esAdmin || sesion.usuario_id === operatorSession.usuario.id);
  const puedeEditarMovimientos = puedeEditarObservaciones;
  const esCajaCerrada = sesion.estado === 'CERRADA';

  let cierrePdfResumen: CierreCajaPdfResumen | undefined;
  if (esCajaCerrada) {
    const montoDeclaradoEfectivo =
      sesion.monto_declarado_efectivo !== null && sesion.monto_declarado_efectivo !== undefined
        ? Number(sesion.monto_declarado_efectivo)
        : undefined;
    const saldoProximoTurno =
      sesion.saldo_proximo_turno !== null && sesion.saldo_proximo_turno !== undefined
        ? Number(sesion.saldo_proximo_turno)
        : undefined;
    const efectivoRetiroSobre =
      montoDeclaradoEfectivo !== undefined
        ? Math.max(0, montoDeclaradoEfectivo - (saldoProximoTurno ?? 0))
        : undefined;
    const totalVouchersTarjetas =
      sesion.total_vouchers_tarjetas !== null && sesion.total_vouchers_tarjetas !== undefined
        ? Number(sesion.total_vouchers_tarjetas)
        : undefined;

    const mostrarConciliacionSistema = !ocultarArqueoCiego;
    const montoSistemaEfectivo = mostrarConciliacionSistema
      ? saldoInicial + efectivoMonto - egresosEfectivoMonto
      : undefined;
    const diferenciaEfectivo =
      mostrarConciliacionSistema &&
      montoSistemaEfectivo !== undefined &&
      montoDeclaradoEfectivo !== undefined
        ? montoDeclaradoEfectivo - montoSistemaEfectivo
        : undefined;

    const movimientosCronologicos: ComprobanteMovimientoItem[] = [...timedMovimientos]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(({ item }) => ({
        horaStr: item.horaStr,
        tipo: item.tipo,
        concepto: item.concepto,
        habitacionNumero: item.habitacionNumero,
        medioPago: item.medioPago,
        importe: item.importe,
        importeOculto: false,
      }));

    cierrePdfResumen = {
      hotelNombre: config.general.nombreHotel || 'Hotel',
      cajaSesionId: sesion.id,
      cajeroNombre: responsableNombre,
      turnoNombre: getShiftById(sessionShiftId).nombre,
      fechaAperturaIso: sesion.fecha_apertura,
      fechaCierreIso: sesion.fecha_cierre || sesion.fecha_apertura,
      saldoInicial,
      montoDeclaradoEfectivo,
      saldoProximoTurno,
      efectivoRetiroSobre,
      totalVouchersTarjetas,
      totalIngresosEfectivo: efectivoMonto,
      totalEgresosEfectivo: egresosEfectivoMonto,
      totalIngresosTarjeta: tarjetaMonto,
      totalEgresosTarjeta: egresosTarjetaMonto,
      totalIngresos,
      totalEgresos,
      mostrarConciliacionSistema,
      montoSistemaEfectivo,
      diferenciaEfectivo,
      observaciones: observaciones || undefined,
      movimientos: movimientosCronologicos,
      pasePosta: habitacionesEnCurso,
    };
  }

  // Arqueo Ciego redaction: hide theoretical balances, initial float, and movement amounts from non-ADMIN roles
  return {
    cajaSesionId: sesion.id,
    esCajaAbierta: sesion.estado === 'ABIERTA',
    esCajaCerrada,
    esAdmin,
    puedeEditarMovimientos,
    puedeEditarObservaciones,
    turnos,
    turnoActivoId,
    aperturaHora,
    responsableNombre,
    observaciones,
    saldoInicial: ocultarArqueoCiego ? 0 : saldoInicial,
    totalIngresos: ocultarArqueoCiego ? 0 : totalIngresos,
    totalEgresos: ocultarArqueoCiego ? 0 : totalEgresos,
    saldoActual: ocultarArqueoCiego ? 0 : saldoActual,
    habitacionesStats: {
      ingresos: checkInsCount,
      extensiones: 0,
      salidas: estadiasFinalizadas.length,
    },
    movimientos: movimientosSalida,
    resumenMediosPago: ocultarArqueoCiego
      ? [
          { medio: 'Efectivo', porcentaje: 0, monto: 0, color: '#10b981' },
          { medio: 'Tarjeta', porcentaje: 0, monto: 0, color: '#0ea5e9' },
        ]
      : [
          { medio: 'Efectivo', porcentaje: efectivoPct, monto: efectivoMonto, color: '#10b981' },
          { medio: 'Tarjeta', porcentaje: tarjetaPct, monto: tarjetaMonto, color: '#0ea5e9' },
        ],
    resumenConceptos: ocultarArqueoCiego
      ? [
          { concepto: 'Estadías', porcentaje: 0, monto: 0, color: '#2563eb' },
          { concepto: 'Consumos', porcentaje: 0, monto: 0, color: '#7c3aed' },
          { concepto: 'Otros ingresos', porcentaje: 0, monto: 0, color: '#3b82f6' },
        ]
      : [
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
    modoArqueoCiegoOculto: ocultarArqueoCiego,
    cierrePdfResumen,
  };
}

export async function registrarMovimientoManualAction(
  input: RegistrarMovimientoManualInput
) {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Debe tener una caja abierta para registrar movimientos.' };
  }

  const parsed = movimientoCajaSchema.safeParse({
    tipo: input.tipo,
    categoria: 'OTROS',
    concepto: input.concepto,
    monto: Number(input.importe),
    medioPago: input.medioPago,
    habitacionNumero: input.habitacionNumero,
    observaciones: input.observaciones,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Datos del movimiento inválidos.',
    };
  }

  const supabase = await createClient();

  try {
    const metodoPagoDb =
      parsed.data.medioPago === 'Efectivo' ? 'EFECTIVO' : 'TARJETA_DEBITO';

    const { data: inserted, error } = await supabase
      .from('movimientos_caja')
      .insert({
        caja_sesion_id: sesion.caja_activa!.id,
        usuario_id: sesion.usuario.id,
        tipo: parsed.data.tipo,
        categoria: parsed.data.categoria,
        concepto: parsed.data.concepto,
        metodo_pago: metodoPagoDb,
        monto: parsed.data.monto,
        comprobante_numero: parsed.data.observaciones || parsed.data.comprobanteNumero || null,
        es_extraordinario: false,
      })
      .select('id')
      .single();

    if (error || !inserted) {
      console.error('Error recording manual shift movement:', error);
      return { success: false, error: 'No se pudo registrar el movimiento.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion:
        parsed.data.tipo === 'INGRESO'
          ? 'REGISTRO_INGRESO_MANUAL'
          : 'REGISTRO_EGRESO_MANUAL',
      tabla_afectada: 'movimientos_caja',
      registro_id: inserted.id,
      detalles: {
        tipo: parsed.data.tipo,
        concepto: parsed.data.concepto,
        medioPago: parsed.data.medioPago,
        importe: parsed.data.monto,
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard/ingresos-egresos');
    revalidatePath('/dashboard');

    return {
      success: true,
      message: `${parsed.data.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} de $ ${parsed.data.monto.toLocaleString('es-AR')} registrado correctamente`,
    };
  } catch (error) {
    console.error('Error recording manual movement:', error);
    return { success: false, error: 'No se pudo registrar el movimiento.' };
  }
}

export async function editarMovimientoManualAction(
  input: EditarMovimientoManualInput
): Promise<{ success: boolean; message?: string; error?: string }> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'No tiene permisos para editar movimientos.' };
  }

  const parsed = editarMovimientoCajaSchema.safeParse({
    movimientoId: input.movimientoId,
    tipo: input.tipo,
    concepto: input.concepto,
    monto: Number(input.importe),
    medioPago: input.medioPago,
    habitacionNumero: input.habitacionNumero,
    observaciones: input.observaciones,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Datos del movimiento inválidos.',
    };
  }

  const supabase = await createClient();

  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('movimientos_caja')
      .select(
        'id, caja_sesion_id, usuario_id, tipo, concepto, metodo_pago, monto, comprobante_numero, es_extraordinario'
      )
      .eq('id', parsed.data.movimientoId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return { success: false, error: 'No se encontró el movimiento especificado.' };
    }

    const { data: parentCaja, error: cajaErr } = await supabase
      .from('cajas_sesion')
      .select('id, estado, usuario_id')
      .eq('id', existing.caja_sesion_id)
      .maybeSingle();

    if (cajaErr || !parentCaja || parentCaja.estado !== 'ABIERTA') {
      return {
        success: false,
        error: 'Solo se pueden editar movimientos de una caja en estado ABIERTA.',
      };
    }

    if (sesion.usuario.rol !== 'ADMIN') {
      const isOwnOpenShift =
        parentCaja.usuario_id === sesion.usuario.id &&
        existing.usuario_id === sesion.usuario.id;
      const isManualShiftMovement =
        !existing.es_extraordinario &&
        (existing.tipo === 'INGRESO' || existing.tipo === 'EGRESO');

      if (!isOwnOpenShift || !isManualShiftMovement) {
        return {
          success: false,
          error: 'Solo puede editar movimientos manuales de su propia caja abierta.',
        };
      }
    }

    const metodoPagoDb =
      parsed.data.medioPago === 'Efectivo' ? 'EFECTIVO' : 'TARJETA_DEBITO';

    const { data: updated, error: updateErr } = await supabase
      .from('movimientos_caja')
      .update({
        tipo: parsed.data.tipo,
        concepto: parsed.data.concepto,
        metodo_pago: metodoPagoDb,
        monto: parsed.data.monto,
        comprobante_numero: parsed.data.observaciones || null,
      })
      .eq('id', parsed.data.movimientoId)
      .select('id')
      .maybeSingle();

    if (updateErr || !updated) {
      if (updateErr) {
        console.error('Error updating manual movement:', updateErr);
      }
      return { success: false, error: 'No se pudo actualizar el movimiento.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'EDICION_MOVIMIENTO_CAJA',
      tabla_afectada: 'movimientos_caja',
      registro_id: existing.id,
      detalles: {
        caja_sesion_id: existing.caja_sesion_id,
        anterior: {
          tipo: existing.tipo,
          concepto: existing.concepto,
          metodo_pago: existing.metodo_pago,
          monto: existing.monto,
          comprobante_numero: existing.comprobante_numero,
        },
        nuevo: {
          tipo: parsed.data.tipo,
          concepto: parsed.data.concepto,
          metodo_pago: metodoPagoDb,
          monto: parsed.data.monto,
          comprobante_numero: parsed.data.observaciones || null,
        },
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard/ingresos-egresos');
    revalidatePath('/dashboard');

    return {
      success: true,
      message: 'Movimiento actualizado correctamente.',
    };
  } catch (error) {
    console.error('Error editing manual movement:', error);
    return { success: false, error: 'No se pudo actualizar el movimiento.' };
  }
}

export async function eliminarMovimientoManualAction(
  movimientoId: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Solo los administradores pueden eliminar movimientos.' };
  }

  const safeId = toUuidOrNull(movimientoId);
  if (!safeId) {
    return { success: false, error: 'Identificador de movimiento inválido.' };
  }

  const supabase = await createClient();

  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('movimientos_caja')
      .select('id, caja_sesion_id, tipo, concepto, metodo_pago, monto, comprobante_numero')
      .eq('id', safeId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return { success: false, error: 'No se encontró el movimiento especificado.' };
    }

    const { data: parentCaja, error: cajaErr } = await supabase
      .from('cajas_sesion')
      .select('id, estado')
      .eq('id', existing.caja_sesion_id)
      .maybeSingle();

    if (cajaErr || !parentCaja || parentCaja.estado !== 'ABIERTA') {
      return {
        success: false,
        error: 'Solo se pueden eliminar movimientos de una caja en estado ABIERTA.',
      };
    }

    const { error: deleteErr } = await supabase
      .from('movimientos_caja')
      .delete()
      .eq('id', safeId);

    if (deleteErr) {
      console.error('Error deleting manual movement:', deleteErr);
      return { success: false, error: 'No se pudo eliminar el movimiento.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'ELIMINACION_MOVIMIENTO_CAJA',
      tabla_afectada: 'movimientos_caja',
      registro_id: existing.id,
      detalles: {
        caja_sesion_id: existing.caja_sesion_id,
        eliminado: {
          tipo: existing.tipo,
          concepto: existing.concepto,
          metodo_pago: existing.metodo_pago,
          monto: existing.monto,
          comprobante_numero: existing.comprobante_numero,
        },
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard/ingresos-egresos');
    revalidatePath('/dashboard');

    return {
      success: true,
      message: 'Movimiento eliminado correctamente.',
    };
  } catch (error) {
    console.error('Error deleting manual movement:', error);
    return { success: false, error: 'No se pudo eliminar el movimiento.' };
  }
}

export async function actualizarSaldoInicialAction(input: {
  cajaSesionId: string;
  montoInicial: number;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Solo los administradores pueden editar el saldo inicial.' };
  }

  const parsed = actualizarSaldoInicialSchema.safeParse({
    cajaSesionId: input.cajaSesionId,
    montoInicial: Number(input.montoInicial),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Saldo inicial inválido.',
    };
  }

  const supabase = await createClient();

  try {
    const { data: caja, error: fetchErr } = await supabase
      .from('cajas_sesion')
      .select('id, estado, monto_inicial')
      .eq('id', parsed.data.cajaSesionId)
      .maybeSingle();

    if (fetchErr || !caja) {
      return { success: false, error: 'No se encontró la sesión de caja especificada.' };
    }

    if (caja.estado !== 'ABIERTA') {
      return {
        success: false,
        error: 'Solo se puede editar el saldo inicial de una caja abierta.',
      };
    }

    const { data: updatedCaja, error: updateErr } = await supabase
      .from('cajas_sesion')
      .update({ monto_inicial: parsed.data.montoInicial })
      .eq('id', parsed.data.cajaSesionId)
      .eq('estado', 'ABIERTA')
      .select('id')
      .maybeSingle();

    if (updateErr || !updatedCaja) {
      if (updateErr) {
        console.error('Error updating initial cash float:', updateErr);
      }
      return {
        success: false,
        error: 'La caja ya no se encuentra abierta o no se pudo actualizar el saldo inicial.',
      };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'EDICION_SALDO_INICIAL_CAJA',
      tabla_afectada: 'cajas_sesion',
      registro_id: caja.id,
      detalles: {
        caja_sesion_id: caja.id,
        monto_anterior: Number(caja.monto_inicial) || 0,
        monto_nuevo: parsed.data.montoInicial,
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard');

    return {
      success: true,
      message: 'Saldo inicial actualizado correctamente.',
    };
  } catch (error) {
    console.error('Error updating initial cash float:', error);
    return { success: false, error: 'No se pudo actualizar el saldo inicial.' };
  }
}

export async function actualizarObservacionesCajaAction(input: {
  cajaSesionId: string;
  observaciones: string;
}): Promise<{ success: boolean; message?: string; error?: string }> {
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

  const safeId = toUuidOrNull(input.cajaSesionId);
  if (!safeId) {
    return { success: false, error: 'Identificador de sesión de caja inválido.' };
  }

  const cleanObs = String(input.observaciones ?? '').trim().slice(0, 500) || null;
  const supabase = await createClient();

  try {
    const { error: rpcError } = await supabase.rpc('rpc_actualizar_observaciones_caja', {
      p_caja_sesion_id: safeId,
      p_observaciones: cleanObs,
    });

    if (rpcError) {
      const msg = (rpcError.message || '').toLowerCase();
      const isMissingRpc =
        rpcError.code === '42883' ||
        rpcError.code === 'PGRST202' ||
        msg.includes('could not find the function') ||
        msg.includes('rpc_actualizar_observaciones_caja');

      if (!isMissingRpc) {
        console.error('rpc_actualizar_observaciones_caja error:', rpcError);
        return {
          success: false,
          error: 'No se pudieron guardar las observaciones de caja.',
        };
      }

      // Fallback when migration is not yet applied
      let query = supabase
        .from('cajas_sesion')
        .update({ observaciones: cleanObs })
        .eq('id', safeId)
        .eq('estado', 'ABIERTA');

      if (sesion.usuario.rol !== 'ADMIN') {
        query = query.eq('usuario_id', sesion.usuario.id);
      }

      const { data: updatedRow, error: updateErr } = await query
        .select('id')
        .maybeSingle();
      if (updateErr || !updatedRow) {
        if (updateErr) {
          console.error('Fallback update observaciones error:', updateErr);
        }
        return {
          success: false,
          error: 'No se pudieron guardar las observaciones de caja.',
        };
      }
    }

    revalidatePath('/dashboard/caja');
    return {
      success: true,
      message: 'Observaciones guardadas correctamente.',
    };
  } catch (error) {
    console.error('Error updating cash observations:', error);
    return { success: false, error: 'No se pudieron guardar las observaciones.' };
  }
}
