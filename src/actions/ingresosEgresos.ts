'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { movimientoCajaSchema } from '@/lib/validation/schemas';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import type {
  EstadoSesionOperativa,
  IngresosEgresosPageData,
  IngresosEgresosPeriodo,
  MovimientoFinancieroItem,
} from '@/types';
import { revalidatePath } from 'next/cache';

const CATEGORY_LABELS: Record<MovimientoFinancieroItem['categoria'], string> = {
  ESTADIAS: 'Estadías',
  BAR_ROOM_SERVICE: 'Bar & Room Service',
  INSUMOS: 'Insumos & Limpieza',
  SERVICIOS: 'Servicios',
  MANTENIMIENTO: 'Mantenimiento & Obras',
  RETIRO_CAJA: 'Retiros & Remesas',
  OTROS: 'Otros',
};

const ARGENTINA_YEAR_MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  year: 'numeric',
  month: 'numeric',
});

function getCurrentPeriodoInArgentina(
  date: Date = new Date()
): IngresosEgresosPeriodo {
  const parts = ARGENTINA_YEAR_MONTH_FORMATTER.formatToParts(date);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);

  return {
    year: Number.isInteger(year) ? year : date.getUTCFullYear(),
    month: Number.isInteger(month) && month >= 1 && month <= 12
      ? month
      : date.getUTCMonth() + 1,
  };
}

function resolvePeriodo(
  periodo?: Partial<IngresosEgresosPeriodo>
): IngresosEgresosPeriodo {
  if (
    periodo &&
    Number.isInteger(periodo.year) &&
    Number.isInteger(periodo.month) &&
    periodo.year! >= 2000 &&
    periodo.year! <= 2100 &&
    periodo.month! >= 1 &&
    periodo.month! <= 12
  ) {
    return {
      year: periodo.year!,
      month: periodo.month!,
    };
  }
  return getCurrentPeriodoInArgentina();
}

function getPreviousPeriodo(
  periodo: IngresosEgresosPeriodo
): IngresosEgresosPeriodo {
  if (periodo.month === 1) {
    return { year: periodo.year - 1, month: 12 };
  }
  return { year: periodo.year, month: periodo.month - 1 };
}

function getMonthRangeInArgentina(periodo: IngresosEgresosPeriodo): {
  startIso: string;
  endIso: string;
} {
  const paddedMonth = String(periodo.month).padStart(2, '0');
  const nextYear = periodo.month === 12 ? periodo.year + 1 : periodo.year;
  const nextMonth = periodo.month === 12 ? 1 : periodo.month + 1;
  const paddedNextMonth = String(nextMonth).padStart(2, '0');

  const startIso = new Date(
    `${periodo.year}-${paddedMonth}-01T00:00:00.000-03:00`
  ).toISOString();
  const endIso = new Date(
    `${nextYear}-${paddedNextMonth}-01T00:00:00.000-03:00`
  ).toISOString();

  return { startIso, endIso };
}

function calculateVariationPct(
  current: number,
  previous: number
): number | null {
  if (previous <= 0) {
    return null;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function formatDateAndHour(isoDate: string): { fechaStr: string; horaStr: string } {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { fechaStr: '--/--/----', horaStr: '--:--' };
  }

  const fechaStr = parsed.toLocaleDateString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const horaStr = parsed.toLocaleTimeString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  return { fechaStr, horaStr };
}

function normalizeCategory(
  raw: unknown
): MovimientoFinancieroItem['categoria'] {
  if (typeof raw === 'string' && raw in CATEGORY_LABELS) {
    return raw as MovimientoFinancieroItem['categoria'];
  }
  return 'OTROS';
}

export async function getIngresosEgresosAction(
  periodoInput?: Partial<IngresosEgresosPeriodo>
): Promise<IngresosEgresosPageData> {
  const sesion = await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  const periodo = resolvePeriodo(periodoInput);
  const previousPeriodo = getPreviousPeriodo(periodo);
  const { startIso, endIso } = getMonthRangeInArgentina(periodo);
  const { startIso: prevStartIso, endIso: prevEndIso } =
    getMonthRangeInArgentina(previousPeriodo);

  const supabase = await createClient();
  const timedMovimientos: Array<{ timestamp: number; item: MovimientoFinancieroItem }> = [];
  let prevTotalIngresos = 0;
  let prevTotalEgresos = 0;

  const isRecepcionista = sesion.usuario.rol === 'RECEPCIONISTA';
  const shouldSkipPagos = isRecepcionista && !sesion.caja_activa;

  const buildErrorResult = (): IngresosEgresosPageData => ({
    periodo,
    kpis: {
      totalIngresos: 0,
      totalEgresos: 0,
      balanceNeto: 0,
      margenOperativo: 0,
      variacionIngresosPct: null,
      variacionEgresosPct: null,
    },
    movimientos: [],
    error:
      'No se pudieron cargar los movimientos del período seleccionado. Intente nuevamente.',
  });

  try {
    let pagosQuery = supabase
      .from('pagos_estadia')
      .select(`
        id,
        metodo,
        monto,
        created_at,
        caja_sesion_id,
        estadias (
          tipo_turno,
          habitaciones (
            numero
          )
        )
      `)
      .gte('created_at', startIso)
      .lt('created_at', endIso)
      .order('created_at', { ascending: false });

    let movQuery = supabase
      .from('movimientos_caja')
      .select(`
        id,
        tipo,
        categoria,
        concepto,
        metodo_pago,
        monto,
        comprobante_numero,
        created_at,
        usuario_id,
        perfiles (
          nombre_completo
        )
      `)
      .gte('created_at', startIso)
      .lt('created_at', endIso)
      .order('created_at', { ascending: false });

    let prevPagosQuery = supabase
      .from('pagos_estadia')
      .select('monto')
      .gte('created_at', prevStartIso)
      .lt('created_at', prevEndIso);

    let prevMovQuery = supabase
      .from('movimientos_caja')
      .select('tipo, monto')
      .gte('created_at', prevStartIso)
      .lt('created_at', prevEndIso);

    if (isRecepcionista) {
      if (sesion.caja_activa) {
        pagosQuery = pagosQuery.eq('caja_sesion_id', sesion.caja_activa.id);
        prevPagosQuery = prevPagosQuery.eq('caja_sesion_id', sesion.caja_activa.id);
      }
      movQuery = movQuery.eq('usuario_id', sesion.usuario.id);
      prevMovQuery = prevMovQuery.eq('usuario_id', sesion.usuario.id);
    }

    const [
      { data: pagosData, error: pagosError },
      { data: movData, error: movError },
      { data: prevPagosData, error: prevPagosError },
      { data: prevMovData, error: prevMovError },
    ] = await Promise.all([
      shouldSkipPagos ? Promise.resolve({ data: [], error: null }) : pagosQuery,
      movQuery,
      shouldSkipPagos ? Promise.resolve({ data: [], error: null }) : prevPagosQuery,
      prevMovQuery,
    ]);

    if (pagosError || movError || prevPagosError || prevMovError) {
      console.error('Error loading treasury movements:', {
        pagosError,
        movError,
        prevPagosError,
        prevMovError,
      });
      return buildErrorResult();
    }

    for (const pago of pagosData || []) {
      const estadiaObj = Array.isArray(pago.estadias) ? pago.estadias[0] : pago.estadias;
      const habObj = estadiaObj?.habitaciones
        ? Array.isArray(estadiaObj.habitaciones)
          ? estadiaObj.habitaciones[0]
          : estadiaObj.habitaciones
        : null;
      const { fechaStr, horaStr } = formatDateAndHour(pago.created_at);

      timedMovimientos.push({
        timestamp: new Date(pago.created_at).getTime() || 0,
        item: {
          id: pago.id,
          fechaStr,
          horaStr,
          tipo: 'INGRESO',
          categoria: 'ESTADIAS',
          categoriaNombre: CATEGORY_LABELS.ESTADIAS,
          concepto:
            estadiaObj?.tipo_turno === 'PERNOCTE'
              ? 'Cobro de estadía pernocte'
              : 'Cobro de estadía',
          habitacionNumero: habObj?.numero,
          medioPago: pago.metodo === 'EFECTIVO' ? 'Efectivo' : 'Tarjeta',
          monto: Number(pago.monto) || 0,
          usuarioNombre: sesion.usuario.nombre_completo,
        },
      });
    }

    for (const mov of movData || []) {
      const monto = Number(mov.monto) || 0;
      if (monto <= 0) continue;

      const categoria = normalizeCategory(mov.categoria);
      const { fechaStr, horaStr } = formatDateAndHour(mov.created_at);
      const perfilObj = Array.isArray(mov.perfiles) ? mov.perfiles[0] : mov.perfiles;

      timedMovimientos.push({
        timestamp: new Date(mov.created_at).getTime() || 0,
        item: {
          id: mov.id,
          fechaStr,
          horaStr,
          tipo: mov.tipo === 'EGRESO' ? 'EGRESO' : 'INGRESO',
          categoria,
          categoriaNombre: CATEGORY_LABELS[categoria],
          concepto: mov.concepto,
          medioPago: mov.metodo_pago === 'EFECTIVO' ? 'Efectivo' : 'Tarjeta',
          comprobanteNumero: mov.comprobante_numero || undefined,
          monto,
          usuarioNombre: perfilObj?.nombre_completo || 'Operador',
        },
      });
    }

    for (const prevPago of prevPagosData || []) {
      prevTotalIngresos += Number(prevPago.monto) || 0;
    }

    for (const prevMov of prevMovData || []) {
      const monto = Number(prevMov.monto) || 0;
      if (monto <= 0) continue;
      if (prevMov.tipo === 'EGRESO') {
        prevTotalEgresos += monto;
      } else {
        prevTotalIngresos += monto;
      }
    }
  } catch (err) {
    console.error('Error loading treasury movements:', err);
    return buildErrorResult();
  }

  timedMovimientos.sort((a, b) => b.timestamp - a.timestamp);
  const movimientos = timedMovimientos.map((m) => m.item);

  const totalIngresos = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((sum, m) => sum + m.monto, 0);
  const totalEgresos = movimientos
    .filter((m) => m.tipo === 'EGRESO')
    .reduce((sum, m) => sum + m.monto, 0);
  const balanceNeto = totalIngresos - totalEgresos;
  const margenOperativo =
    totalIngresos > 0 ? Number(((balanceNeto / totalIngresos) * 100).toFixed(1)) : 0;

  return {
    periodo,
    kpis: {
      totalIngresos,
      totalEgresos,
      balanceNeto,
      margenOperativo,
      variacionIngresosPct: calculateVariationPct(totalIngresos, prevTotalIngresos),
      variacionEgresosPct: calculateVariationPct(totalEgresos, prevTotalEgresos),
    },
    movimientos,
  };
}

export async function registrarMovimientoExtraordinarioAction(input: {
  tipo: 'INGRESO' | 'EGRESO';
  categoria: string;
  concepto: string;
  monto: number;
  medioPago: 'Efectivo' | 'Tarjeta';
  comprobanteNumero?: string;
  habitacionNumero?: string;
}) {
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
    ...input,
    monto: Number(input.monto),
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
        comprobante_numero: parsed.data.comprobanteNumero || null,
        es_extraordinario: true,
      })
      .select('id')
      .single();

    if (error || !inserted) {
      console.error('Error recording treasury movement:', error);
      return { success: false, error: 'No se pudo guardar el movimiento.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion:
        parsed.data.tipo === 'INGRESO'
          ? 'REGISTRO_INGRESO_TESORERIA'
          : 'REGISTRO_EGRESO_TESORERIA',
      tabla_afectada: 'movimientos_caja',
      registro_id: inserted.id,
      detalles: {
        ...parsed.data,
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/ingresos-egresos');
    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard');

    return { success: true, message: 'Movimiento registrado con éxito' };
  } catch (error) {
    console.error('Error recording extraordinary movement:', error);
    return { success: false, error: 'No se pudo guardar el movimiento.' };
  }
}
