'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  getAuthenticatedSession,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { cerrarCajaCiegaSchema } from '@/lib/validation/schemas';
import {
  DEFAULT_WORK_SHIFT_TIMEZONE,
  getCurrentShift,
  getShiftById,
  isWorkShiftId,
} from '@/lib/shifts/workShifts';
import { getConfiguracionAction } from './configuracion';
import { getHabitacionesRack } from './rack';
import { redirect } from 'next/navigation';
import type {
  EstadoSesionOperativa,
  CierreCajaInput,
  ComprobanteCierreCaja,
  ComprobanteMovimientoItem,
  ResultadoCierreCaja,
  VerificacionArqueoCaja,
  CierreCajaAuditoriaRow,
  LogAuditoriaConUsuario,
  PasePostaItem,
  Json,
} from '@/types';
import { revalidatePath } from 'next/cache';

export interface CajaActionResult {
  error?: string;
  success?: boolean;
}

export interface UltimoPasePostaResumen {
  cajaSesionId: string;
  fechaCierre: string | null;
  cajeroSaliente: string;
  saldoProximoTurno: number;
  habitaciones: PasePostaItem[];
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

async function buildPasePostaSnapshot(): Promise<PasePostaItem[]> {
  const rooms = await getHabitacionesRack();
  const estadosOcupados = new Set(['OCUPADA', 'POR_VENCER', 'EN_COBRO']);

  return rooms
    .filter((r) => estadosOcupados.has(r.estado_actual) && r.estadia_activa !== null)
    .map((r) => {
      const est = r.estadia_activa!;
      const montoTiempo = Number(est.monto_tiempo) || 0;
      const montoConsumos = Number(est.monto_consumos) || 0;
      return {
        habitacion_id: r.id,
        habitacion_numero: r.numero,
        categoria: r.categoria.nombre,
        estadia_id: est.id,
        fecha_ingreso: est.fecha_ingreso,
        fecha_vencimiento_estimada: est.fecha_vencimiento_estimada,
        monto_tiempo: montoTiempo,
        monto_consumos: montoConsumos,
        saldo_pendiente: montoTiempo + montoConsumos,
        patente_vehiculo: est.patente_vehiculo,
      };
    });
}

/**
 * Returns currently occupied rooms for Shift Handover (Pase de Posta) preview.
 */
export async function getHabitacionesOcupadasPasePostaAction(): Promise<PasePostaItem[]> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });
  return buildPasePostaSnapshot();
}

/**
 * Returns the Shift Handover (Pase de Posta) from the last closed cash session
 * via SECURITY DEFINER RPC `rpc_get_ultimo_pase_posta` (no sensitive cash totals exposed).
 */
export async function getUltimoPasePostaAction(): Promise<UltimoPasePostaResumen | null> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('rpc_get_ultimo_pase_posta');

    if (error || !Array.isArray(data) || data.length === 0) {
      return null;
    }

    const row = data[0];
    const habitaciones = parsePasePosta(row.pase_posta);

    return {
      cajaSesionId: row.caja_sesion_id,
      fechaCierre: row.fecha_cierre,
      cajeroSaliente: row.cajero_nombre || 'Turno anterior',
      saldoProximoTurno: Number(row.saldo_proximo_turno) || 0,
      habitaciones,
    };
  } catch (err) {
    console.error('Error loading latest shift handover:', err);
    return null;
  }
}

/**
 * Returns the authenticated operator session state.
 */
export async function getEstadoSesionOperativa(): Promise<EstadoSesionOperativa | null> {
  return getAuthenticatedSession();
}

/**
 * Opens a new cash register shift session ([CAJA-01]).
 */
export async function abrirCajaAction(formData: FormData): Promise<CajaActionResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'No autenticado. Por favor inicie sesión.' };
  }

  const montoInicialRaw = formData.get('monto_inicial');
  const observaciones = String(formData.get('observaciones') ?? '').trim().slice(0, 500) || null;
  const monto_inicial = Number(montoInicialRaw);

  if (!Number.isFinite(monto_inicial) || monto_inicial < 0 || monto_inicial > 100_000_000) {
    return { error: 'El monto inicial debe ser un número mayor o igual a 0.' };
  }

  const userId = sesion.usuario.id;
  const turnoActual = getCurrentShift().id;
  const fechaAperturaIso = new Date().toISOString();

  let alreadyOpen = false;

  try {
    const supabase = await createClient();

    // Server-authoritative carryover balance lookup from the last closed cash session
    let saldoEsperadoAnterior: number | null = null;
    try {
      const { data: ultimoCierre, error: ultimoErr } = await supabase.rpc(
        'rpc_get_ultimo_pase_posta'
      );
      if (!ultimoErr && Array.isArray(ultimoCierre) && ultimoCierre.length > 0) {
        const rawSaldo = ultimoCierre[0]?.saldo_proximo_turno;
        if (rawSaldo !== undefined && rawSaldo !== null && Number.isFinite(Number(rawSaldo))) {
          saldoEsperadoAnterior = Number(rawSaldo);
        }
      }
    } catch (err) {
      console.error('Error loading authoritative previous carryover balance:', err);
    }

    const hayDiscrepanciaApertura =
      saldoEsperadoAnterior !== null &&
      Math.abs(monto_inicial - saldoEsperadoAnterior) > 0.009;

    const { data: cajaExistente, error: existingErr } = await supabase
      .from('cajas_sesion')
      .select('id')
      .eq('usuario_id', userId)
      .eq('estado', 'ABIERTA')
      .maybeSingle();

    if (existingErr) {
      console.error('Error checking open cash session:', existingErr);
      return { error: 'No se pudo verificar el estado de la caja.' };
    }

    if (cajaExistente) {
      alreadyOpen = true;
    } else {
      if (hayDiscrepanciaApertura && !observaciones) {
        return {
          error:
            'El monto inicial difiere del saldo dejado por el turno anterior. Debe ingresar una observación justificando la diferencia.',
        };
      }

      const baseInsert = {
        usuario_id: userId,
        monto_inicial,
        estado: 'ABIERTA' as const,
        fecha_apertura: fechaAperturaIso,
        observaciones,
      };

      let insertedId: string | null = null;
      const firstInsert = await supabase
        .from('cajas_sesion')
        .insert({
          ...baseInsert,
          turno: turnoActual,
        })
        .select('id')
        .single();

      let insertErr = firstInsert.error;
      insertedId = firstInsert.data?.id ?? null;

      if (insertErr && isMissingColumnError(insertErr)) {
        const retry = await supabase
          .from('cajas_sesion')
          .insert(baseInsert)
          .select('id')
          .single();
        insertErr = retry.error;
        insertedId = retry.data?.id ?? null;
      }

      if (insertErr) {
        console.error('Error opening cash session:', insertErr);
        return { error: 'No se pudo registrar la apertura de caja.' };
      }

      if (hayDiscrepanciaApertura && saldoEsperadoAnterior !== null) {
        await supabase.from('logs_auditoria').insert({
          usuario_id: userId,
          accion: 'DISCREPANCIA_APERTURA_CAJA',
          tabla_afectada: 'cajas_sesion',
          registro_id: insertedId,
          detalles: {
            caja_sesion_id: insertedId,
            saldo_esperado_anterior: saldoEsperadoAnterior,
            monto_inicial_declarado: monto_inicial,
            diferencia: monto_inicial - saldoEsperadoAnterior,
            observaciones,
            operador: sesion.usuario.nombre_completo,
          },
        });
      }
    }
  } catch (err) {
    console.error('Unexpected error opening cash session:', err);
    return { error: 'Ocurrió un error al abrir la caja.' };
  }

  if (alreadyOpen) {
    redirect('/dashboard');
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/caja');
  redirect('/dashboard');
}

function isMissingFunctionError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42883' ||
    error.code === 'PGRST202' ||
    msg.includes('could not find the function') ||
    msg.includes('does not exist')
  );
}

function formatHourAr(isoDate: string | null | undefined): string {
  if (!isoDate) return '--:--';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(parsed);
}

function formatMetodoLabel(metodo: string): string {
  switch (metodo) {
    case 'EFECTIVO':
      return 'Efectivo';
    case 'MERCADO_PAGO_QR':
      return 'QR / MP';
    case 'TARJETA_DEBITO':
      return 'Tarjeta Débito';
    case 'TARJETA_CREDITO':
      return 'Tarjeta Crédito';
    case 'TRANSFERENCIA':
      return 'Transferencia';
    default:
      return metodo;
  }
}

/**
 * Verifies the declared physical cash count against the system balance before sealing.
 * Strictly respects blind close mode for non-ADMIN roles.
 */
export async function verificarArqueoCajaAction(input: {
  cajaSesionId: string;
  montoDeclaradoEfectivo: number;
}): Promise<VerificacionArqueoCaja> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { coincide: false, modoCiego: true, error: err.message };
    }
    return { coincide: false, modoCiego: true, error: 'Acceso denegado.' };
  }

  if (sesion.caja_activa?.id !== input.cajaSesionId) {
    return {
      coincide: false,
      modoCiego: true,
      error: 'Identificador de sesión de caja no válido para el operador actual.',
    };
  }

  const montoDeclarado = Number(input.montoDeclaradoEfectivo);
  if (!Number.isFinite(montoDeclarado) || montoDeclarado < 0) {
    return {
      coincide: false,
      modoCiego: true,
      error: 'El monto declarado debe ser mayor o igual a 0.',
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('rpc_verificar_arqueo_caja', {
      p_caja_sesion_id: input.cajaSesionId,
      p_monto_declarado: montoDeclarado,
    });

    if (!error && data && typeof data === 'object' && !Array.isArray(data)) {
      const obj = data as Record<string, unknown>;
      const modoCiego = Boolean(obj.modo_ciego);
      const limiteAlcanzado = Boolean(obj.limite_alcanzado);
      const base: VerificacionArqueoCaja = {
        coincide: limiteAlcanzado ? false : Boolean(obj.coincide),
        modoCiego,
        limiteAlcanzado,
        intentosRestantes:
          typeof obj.intentos_restantes === 'number'
            ? obj.intentos_restantes
            : undefined,
      };
      if (!modoCiego) {
        base.montoInicial = Number(obj.monto_inicial) || 0;
        base.cobrosEfectivo = Number(obj.cobros_efectivo) || 0;
        base.ingresosEfectivo = Number(obj.ingresos_efectivo) || 0;
        base.egresosEfectivo = Number(obj.egresos_efectivo) || 0;
        base.totalSistemaEfectivo = Number(obj.total_sistema_efectivo) || 0;
        base.diferenciaEfectivo = Number(obj.diferencia_efectivo) || 0;
      }
      return base;
    }

    if (error && !isMissingFunctionError(error)) {
      console.error('rpc_verificar_arqueo_caja error:', error);
      return {
        coincide: false,
        modoCiego: true,
        error: 'No se pudo verificar el arqueo de caja.',
      };
    }

    // Graceful fallback when migration hasn't been applied yet
    const [config, pagosRes, movsRes] = await Promise.all([
      getConfiguracionAction(),
      supabase
        .from('pagos_estadia')
        .select('monto')
        .eq('caja_sesion_id', input.cajaSesionId)
        .eq('metodo', 'EFECTIVO'),
      supabase
        .from('movimientos_caja')
        .select('tipo, monto')
        .eq('caja_sesion_id', input.cajaSesionId)
        .eq('metodo_pago', 'EFECTIVO'),
    ]);

    const montoInicial = Number(sesion.caja_activa.monto_inicial) || 0;
    const cobrosEfectivo = (pagosRes.data || []).reduce(
      (sum, row) => sum + (Number(row.monto) || 0),
      0
    );
    const ingresosEfectivo = (movsRes.data || [])
      .filter((m) => m.tipo === 'INGRESO')
      .reduce((sum, m) => sum + (Number(m.monto) || 0), 0);
    const egresosEfectivo = (movsRes.data || [])
      .filter((m) => m.tipo === 'EGRESO')
      .reduce((sum, m) => sum + (Number(m.monto) || 0), 0);

    const totalSistemaEfectivo =
      montoInicial + cobrosEfectivo + ingresosEfectivo - egresosEfectivo;
    const diferenciaEfectivo = montoDeclarado - totalSistemaEfectivo;
    const coincide = Math.abs(diferenciaEfectivo) < 0.009;
    const modoCiego =
      config.seguridad.modoArqueoCiego && sesion.usuario.rol !== 'ADMIN';

    if (modoCiego) {
      return { coincide, modoCiego: true };
    }

    return {
      coincide,
      modoCiego: false,
      montoInicial,
      cobrosEfectivo,
      ingresosEfectivo,
      egresosEfectivo,
      totalSistemaEfectivo,
      diferenciaEfectivo,
    };
  } catch (err) {
    console.error('Error verifying cash count:', err);
    return {
      coincide: false,
      modoCiego: true,
      error: 'No se pudo verificar el arqueo de caja.',
    };
  }
}

/**
 * [CAJA-03] / [CAJA-04] / [CAJA-05] Blind cash close via atomic Postgres RPC `rpc_cerrar_caja_ciega`.
 * Never exposes `montoSistemaEfectivo` or `diferenciaEfectivo` to non-ADMIN roles when blind mode is active.
 * Keeps the user authenticated so the post-close receipt can be printed before calling `finalizarTurnoSignOutAction`.
 */
export async function cerrarCajaCiegaAction(input: CierreCajaInput): Promise<ResultadoCierreCaja> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado.' };
  }

  const parsed = cerrarCajaCiegaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de cierre de caja inválidos.',
    };
  }

  const {
    cajaSesionId,
    billetes,
    totalVouchersTarjetas,
    saldoProximoTurno,
    observaciones,
  } = parsed.data;

  if (sesion.caja_activa?.id !== cajaSesionId) {
    return { error: 'Identificador de sesión de caja no válido para el operador actual.' };
  }

  const montoDeclaradoLocal = billetes.reduce(
    (acc, item) => acc + item.denominacion * item.cantidad,
    0
  );

  if (saldoProximoTurno > montoDeclaradoLocal) {
    return {
      error:
        'El saldo para el próximo turno no puede superar el efectivo físico contado.',
    };
  }

  try {
    const supabase = await createClient();

    const [config, pasePosta] = await Promise.all([
      getConfiguracionAction(),
      buildPasePostaSnapshot(),
    ]);

    const pasePostaJson = JSON.parse(JSON.stringify(pasePosta)) as Json;

    let rpcResult = await supabase.rpc('rpc_cerrar_caja_ciega', {
      p_caja_sesion_id: cajaSesionId,
      p_billetes: billetes as unknown as Json,
      p_observaciones: observaciones ?? null,
      p_pase_posta: pasePostaJson,
      p_saldo_proximo_turno: saldoProximoTurno,
      p_total_vouchers_tarjetas: totalVouchersTarjetas,
    });

    // Graceful fallback ONLY if DB does not have the 6-arg overload yet
    if (rpcResult.error && isMissingFunctionError(rpcResult.error)) {
      rpcResult = await supabase.rpc('rpc_cerrar_caja_ciega', {
        p_caja_sesion_id: cajaSesionId,
        p_billetes: billetes as unknown as Json,
        p_observaciones: observaciones ?? null,
        p_pase_posta: pasePostaJson,
      });
    }

    if (rpcResult.error) {
      console.error('rpc_cerrar_caja_ciega error:', rpcResult.error);
      return { error: rpcResult.error.message || 'No se pudo completar el cierre de caja.' };
    }

    // Fetch sealed shift movements AFTER rpc_cerrar_caja_ciega commits to avoid TOCTOU drift
    const [pagosRes, movsRes] = await Promise.all([
      supabase
        .from('pagos_estadia')
        .select(
          `
          id,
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
        .eq('caja_sesion_id', cajaSesionId)
        .order('created_at', { ascending: true }),
      supabase
        .from('movimientos_caja')
        .select('id, tipo, concepto, metodo_pago, monto, created_at')
        .eq('caja_sesion_id', cajaSesionId)
        .order('created_at', { ascending: true }),
    ]);

    const resultObj =
      rpcResult.data && typeof rpcResult.data === 'object' && !Array.isArray(rpcResult.data)
        ? (rpcResult.data as Record<string, unknown>)
        : null;

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard/auditoria');
    revalidatePath('/caja/apertura');

    const montoDeclaradoEfectivo =
      Number(resultObj?.monto_declarado_efectivo) || montoDeclaradoLocal;
    const saldoProximoFinal =
      resultObj?.saldo_proximo_turno !== undefined
        ? Number(resultObj.saldo_proximo_turno) || 0
        : saldoProximoTurno;
    const efectivoRetiroSobre =
      resultObj?.efectivo_retiro !== undefined
        ? Number(resultObj.efectivo_retiro) || 0
        : Math.max(0, montoDeclaradoEfectivo - saldoProximoFinal);
    const vouchersFinal =
      resultObj?.total_vouchers_tarjetas !== undefined
        ? Number(resultObj.total_vouchers_tarjetas) || 0
        : totalVouchersTarjetas;

    const modoCiegoEfectivo =
      sesion.usuario.rol !== 'ADMIN' && config.seguridad.modoArqueoCiego;
    const puedeVerTotalesSistema = !modoCiegoEfectivo;

    // Build printable movements list after the shift is atomically sealed in DB
    interface TimedComprobanteItem {
      ts: number;
      rawImporte: number;
      esEfectivo: boolean;
      item: ComprobanteMovimientoItem;
    }

    const timedItems: TimedComprobanteItem[] = [];
    for (const pago of pagosRes.data || []) {
      const est = Array.isArray(pago.estadias) ? pago.estadias[0] : pago.estadias;
      const hab = est?.habitaciones
        ? Array.isArray(est.habitaciones)
          ? est.habitaciones[0]
          : est.habitaciones
        : null;
      const concepto =
        est?.tipo_turno === 'PERNOCTE'
          ? 'Estadía pernocte'
          : typeof est?.duracion_minutos === 'number' && est.duracion_minutos > 0
            ? est.duracion_minutos % 60 === 0
              ? `Estadía ${est.duracion_minutos / 60} h`
              : `Estadía ${est.duracion_minutos} min`
            : 'Cobro de estadía';

      const rawMonto = Number(pago.monto) || 0;
      timedItems.push({
        ts: new Date(pago.created_at).getTime() || 0,
        rawImporte: rawMonto,
        esEfectivo: pago.metodo === 'EFECTIVO',
        item: {
          horaStr: formatHourAr(pago.created_at),
          tipo: 'INGRESO',
          concepto,
          habitacionNumero: hab?.numero ?? undefined,
          medioPago: formatMetodoLabel(pago.metodo),
          importe: rawMonto,
          importeOculto: false,
        },
      });
    }

    for (const mov of movsRes.data || []) {
      const rawMonto = Number(mov.monto) || 0;
      timedItems.push({
        ts: new Date(mov.created_at).getTime() || 0,
        rawImporte: rawMonto,
        esEfectivo: mov.metodo_pago === 'EFECTIVO',
        item: {
          horaStr: formatHourAr(mov.created_at),
          tipo: mov.tipo === 'EGRESO' ? 'EGRESO' : 'INGRESO',
          concepto: mov.concepto,
          medioPago: formatMetodoLabel(mov.metodo_pago),
          importe: rawMonto,
          importeOculto: false,
        },
      });
    }

    timedItems.sort((a, b) => a.ts - b.ts);
    const movimientosComprobante = timedItems.map((entry) => entry.item);

    const saldoInicialFinal =
      resultObj?.monto_inicial !== undefined
        ? Number(resultObj.monto_inicial) || 0
        : Number(sesion.caja_activa.monto_inicial) || 0;

    const totalIngresosEfectivo = timedItems
      .filter((entry) => entry.item.tipo === 'INGRESO' && entry.esEfectivo)
      .reduce((sum, entry) => sum + entry.rawImporte, 0);
    const totalEgresosEfectivo = timedItems
      .filter((entry) => entry.item.tipo === 'EGRESO' && entry.esEfectivo)
      .reduce((sum, entry) => sum + entry.rawImporte, 0);
    const totalIngresosTarjeta = timedItems
      .filter((entry) => entry.item.tipo === 'INGRESO' && !entry.esEfectivo)
      .reduce((sum, entry) => sum + entry.rawImporte, 0);
    const totalEgresosTarjeta = timedItems
      .filter((entry) => entry.item.tipo === 'EGRESO' && !entry.esEfectivo)
      .reduce((sum, entry) => sum + entry.rawImporte, 0);

    const totalIngresosCalculado = totalIngresosEfectivo + totalIngresosTarjeta;
    const totalEgresosCalculado = totalEgresosEfectivo + totalEgresosTarjeta;

    const shiftId =
      sesion.caja_activa.turno && isWorkShiftId(sesion.caja_activa.turno)
        ? sesion.caja_activa.turno
        : getCurrentShift().id;
    const turnoNombre = getShiftById(shiftId).nombre;
    const fechaCierreIso = String(resultObj?.fecha_cierre || new Date().toISOString());

    const comprobante: ComprobanteCierreCaja = {
      hotelNombre: config.general.nombreHotel || 'Hotel',
      cajaSesionId,
      cajeroNombre: sesion.usuario.nombre_completo,
      turnoNombre,
      fechaApertura: sesion.caja_activa.fecha_apertura,
      fechaCierre: fechaCierreIso,
      billetes,
      montoDeclaradoEfectivo,
      saldoProximoTurno: saldoProximoFinal,
      efectivoRetiroSobre,
      totalVouchersTarjetas: vouchersFinal,
      observaciones: observaciones || undefined,
      movimientos: movimientosComprobante,
      pasePosta,
      modoCiego: modoCiegoEfectivo,
      tieneDiferencia: Boolean(resultObj?.tiene_diferencia),
      montoInicial: saldoInicialFinal,
      saldoInicial: saldoInicialFinal,
      totalIngresosEfectivo,
      totalEgresosEfectivo,
      totalIngresosTarjeta,
      totalEgresosTarjeta,
      totalIngresos: totalIngresosCalculado,
      totalEgresos: totalEgresosCalculado,
    };

    const baseResponse: ResultadoCierreCaja = {
      success: true,
      cajaSesionId,
      montoDeclaradoEfectivo,
      saldoProximoTurno: saldoProximoFinal,
      efectivoRetiroSobre,
      totalVouchersTarjetas: vouchersFinal,
      tieneDiferencia: Boolean(resultObj?.tiene_diferencia),
      comprobante,
    };

    if (puedeVerTotalesSistema && resultObj) {
      const montoSistemaEfectivo =
        resultObj.total_sistema_efectivo !== undefined
          ? Number(resultObj.total_sistema_efectivo) || 0
          : undefined;
      const diferenciaEfectivo =
        resultObj.diferencia_efectivo !== undefined
          ? Number(resultObj.diferencia_efectivo) || 0
          : undefined;

      baseResponse.montoSistemaEfectivo = montoSistemaEfectivo;
      baseResponse.diferenciaEfectivo = diferenciaEfectivo;

      comprobante.montoSistemaEfectivo = montoSistemaEfectivo;
      comprobante.diferenciaEfectivo = diferenciaEfectivo;
    }

    return baseResponse;
  } catch (err) {
    console.error('Error closing blind cash session:', err);
    return { error: 'No se pudo completar el cierre de caja.' };
  }
}

/**
 * Signs out the operator after they finish reviewing/printing the post-close cash receipt.
 */
export async function finalizarTurnoSignOutAction(): Promise<{ success: boolean }> {
  const supabase = await createClient();
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore transport errors during sign-out
  }
  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/caja/cierre');
  return { success: true };
}

/**
 * Queries cash session history for the Executive Audit module (ADMIN only)
 * via SECURITY DEFINER RPC `rpc_get_historial_cajas`.
 */
export async function getHistorialCajasAction(): Promise<CierreCajaAuditoriaRow[]> {
  await requireOperatorSession({ allowedRoles: ['ADMIN'] });

  const supabase = await createClient();

  try {
    const { data, error } = await supabase.rpc('rpc_get_historial_cajas', {
      p_limit: 50,
    });

    if (error || !Array.isArray(data) || data.length === 0) {
      return [];
    }

    return data.map((item) => ({
      id: item.id,
      usuario_id: item.usuario_id,
      cajero_nombre: item.cajero_nombre || 'Operador',
      monto_inicial: Number(item.monto_inicial) || 0,
      monto_declarado_efectivo: item.monto_declarado_efectivo,
      total_sistema_efectivo: item.total_sistema_efectivo,
      diferencia_efectivo: item.diferencia_efectivo,
      estado: item.estado,
      fecha_apertura: item.fecha_apertura,
      fecha_cierre: item.fecha_cierre,
      observaciones: item.observaciones,
      pase_posta: parsePasePosta(item.pase_posta),
    }));
  } catch (err) {
    console.error('Error loading cash history:', err);
    return [];
  }
}

/**
 * Queries audit logs for the Executive Audit module (ADMIN only).
 */
export async function getLogsAuditoriaAction(): Promise<LogAuditoriaConUsuario[]> {
  await requireOperatorSession({ allowedRoles: ['ADMIN'] });

  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from('logs_auditoria')
      .select('id, usuario_id, accion, tabla_afectada, registro_id, detalles, created_at, perfiles(nombre_completo)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) {
      return [];
    }

    return data.map((row) => {
      const perfil = Array.isArray(row.perfiles) ? row.perfiles[0] : row.perfiles;
      return {
        id: row.id,
        usuario_id: row.usuario_id,
        accion: row.accion,
        tabla_afectada: row.tabla_afectada,
        registro_id: row.registro_id,
        detalles: row.detalles,
        created_at: row.created_at,
        usuario_nombre: perfil?.nombre_completo ?? null,
      };
    });
  } catch (err) {
    console.error('Error loading audit logs:', err);
    return [];
  }
}
