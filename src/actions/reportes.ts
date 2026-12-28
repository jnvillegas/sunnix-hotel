'use server';

import { createClient } from '@/lib/supabase/server';
import { requireOperatorSession } from '@/lib/auth/sessionGuard';
import {
  DEFAULT_WORK_SHIFT_TIMEZONE,
  WORK_SHIFTS,
  getCurrentShift,
  type WorkShiftId,
} from '@/lib/shifts/workShifts';
import type { ReporteFiltroInput, ReportesGerencialesResponse } from '@/types';

const SHIFT_COLORS: Record<WorkShiftId, string> = {
  MANANA: '#10b981',
  TARDE: '#2563eb',
  NOCHE: '#8b5cf6',
};

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const ARGENTINA_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function getTodayDateInArgentina(date: Date = new Date()): string {
  const parts = ARGENTINA_DATE_FORMATTER.formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function resolveDateRange(filtro?: ReporteFiltroInput): {
  startIso: string;
  endIso: string;
  turno: 'TODOS' | WorkShiftId;
} {
  const todayAr = getTodayDateInArgentina();
  const rawDesde =
    filtro?.fechaDesde && ISO_DATE_REGEX.test(filtro.fechaDesde)
      ? filtro.fechaDesde
      : todayAr;
  const rawHasta =
    filtro?.fechaHasta && ISO_DATE_REGEX.test(filtro.fechaHasta)
      ? filtro.fechaHasta
      : rawDesde;

  const [fechaDesde, fechaHasta] =
    rawDesde <= rawHasta ? [rawDesde, rawHasta] : [rawHasta, rawDesde];

  const startIso = new Date(`${fechaDesde}T00:00:00.000-03:00`).toISOString();
  const endIso = new Date(`${fechaHasta}T23:59:59.999-03:00`).toISOString();

  const turno =
    filtro?.turno === 'MANANA' ||
    filtro?.turno === 'TARDE' ||
    filtro?.turno === 'NOCHE'
      ? filtro.turno
      : 'TODOS';

  return { startIso, endIso, turno };
}

function matchesShiftFilter(
  timestamp: string | null | undefined,
  turno: 'TODOS' | WorkShiftId
): boolean {
  if (turno === 'TODOS') return true;
  if (!timestamp) return false;
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return false;
  return getCurrentShift(parsed).id === turno;
}

interface ReporteResumenAggregates {
  totalEstadias: number;
  totalFacturadoEstadias: number;
  montoEstadias: number;
  montoConsumosEstadias: number;
  comprobantesEmitidosCount: number;
  shiftTotals: Record<WorkShiftId, number>;
  totalPagos: number;
  montoEfectivo: number;
  montoConsumosTabla: number;
  personalActivo: number;
}

function isMissingRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === 'PGRST202' || error.code === '42883';
}

function buildReportResponse(agg: ReporteResumenAggregates): ReportesGerencialesResponse {
  const {
    totalEstadias,
    totalFacturadoEstadias,
    montoEstadias,
    montoConsumosEstadias,
    comprobantesEmitidosCount,
    shiftTotals,
    totalPagos,
    montoEfectivo,
    montoConsumosTabla,
    personalActivo,
  } = agg;

  const totalIngresos =
    totalFacturadoEstadias > 0 ? totalFacturadoEstadias : totalPagos;

  const comprobantesPorcentaje =
    totalEstadias > 0
      ? Math.round((comprobantesEmitidosCount / totalEstadias) * 100)
      : 0;

  const ingresosPorTurno = WORK_SHIFTS.map((shift) => ({
    turnoNombre: shift.nombre,
    horario: shift.horario,
    monto: shiftTotals[shift.id],
    color: SHIFT_COLORS[shift.id],
  }));

  const montoConsumos =
    montoConsumosTabla > 0 ? montoConsumosTabla : montoConsumosEstadias;
  const totalConceptos = montoEstadias + montoConsumos;

  const pctEstadias =
    totalConceptos > 0 ? Math.round((montoEstadias / totalConceptos) * 100) : 0;
  const pctConsumos =
    totalConceptos > 0 ? Math.max(0, 100 - pctEstadias) : 0;

  const ingresosPorConcepto = [
    {
      concepto: 'Estadías',
      monto: montoEstadias,
      porcentaje: pctEstadias,
      color: '#2563eb',
    },
    {
      concepto: 'Consumos',
      monto: montoConsumos,
      porcentaje: pctConsumos,
      color: '#8b5cf6',
    },
  ];

  const montoDigital = Math.max(0, totalPagos - montoEfectivo);
  const pctEfectivo =
    totalPagos > 0 ? Math.round((montoEfectivo / totalPagos) * 100) : 0;
  const pctDigital = totalPagos > 0 ? Math.max(0, 100 - pctEfectivo) : 0;

  const metodosPago = [
    { metodo: 'Efectivo', monto: montoEfectivo, porcentaje: pctEfectivo },
    { metodo: 'Tarjeta / Digital', monto: montoDigital, porcentaje: pctDigital },
  ];

  const ingresoPromedio =
    totalEstadias > 0 ? Math.round(totalIngresos / totalEstadias) : 0;

  return {
    kpis: {
      ingresos: {
        valor: totalIngresos,
        variacionPorcentaje: 0,
        esPositiva: true,
      },
      egresos: {
        valor: 0,
        variacionPorcentaje: 0,
        esPositiva: true,
      },
      ocupacionPromedio: {
        valor: 0,
        variacionPorcentaje: 0,
        esPositiva: true,
      },
      personalActivo,
    },
    ocupacionDiaria: [],
    ingresosPorTurno,
    ingresosPorConcepto,
    tiempoPromedioLimpieza: {
      promedioMinutos: 0,
      variacionPorcentaje: 0,
      porCategoria: [],
    },
    metodosPago,
    detalleHabitaciones: [],
    resumenComparativo: [
      {
        indicador: 'Ingresos',
        actualStr: `$ ${totalIngresos.toLocaleString('es-AR')}`,
        mesAnteriorStr: '—',
        variacionStr: '—',
        esAumento: true,
      },
      {
        indicador: 'Cantidad de estadías',
        actualStr: `${totalEstadias}`,
        mesAnteriorStr: '—',
        variacionStr: '—',
        esAumento: true,
      },
      {
        indicador: 'Ingreso promedio por estadía',
        actualStr: `$ ${ingresoPromedio.toLocaleString('es-AR')}`,
        mesAnteriorStr: '—',
        variacionStr: '—',
        esAumento: true,
      },
      {
        indicador: 'Comprobantes emitidos (caja registradora)',
        actualStr: `${comprobantesEmitidosCount} / ${totalEstadias} (${comprobantesPorcentaje}%)`,
        mesAnteriorStr: '—',
        variacionStr: `${comprobantesPorcentaje}%`,
        esAumento: comprobantesPorcentaje >= 80,
      },
    ],
    comprobantesEmitidos: {
      emitidos: comprobantesEmitidosCount,
      totalEstadias,
      porcentaje: comprobantesPorcentaje,
    },
  };
}

export async function getReportesGerencialesAction(
  filtro?: ReporteFiltroInput
): Promise<ReportesGerencialesResponse> {
  await requireOperatorSession({ allowedRoles: ['ADMIN'] });

  const { startIso, endIso, turno } = resolveDateRange(filtro);

  const supabase = await createClient();

  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc('rpc_reporte_resumen', {
      p_desde: startIso,
      p_hasta: endIso,
      p_turno: turno === 'TODOS' ? null : turno,
    });

    if (!rpcError && rpcData && typeof rpcData === 'object' && !Array.isArray(rpcData)) {
      const row = rpcData as Record<string, unknown>;
      return buildReportResponse({
        totalEstadias: Number(row.total_estadias) || 0,
        totalFacturadoEstadias: Number(row.total_facturado_estadias) || 0,
        montoEstadias: Number(row.monto_estadias) || 0,
        montoConsumosEstadias: Number(row.monto_consumos_estadias) || 0,
        comprobantesEmitidosCount: Number(row.comprobantes_emitidos) || 0,
        shiftTotals: {
          MANANA: Number(row.turno_manana) || 0,
          TARDE: Number(row.turno_tarde) || 0,
          NOCHE: Number(row.turno_noche) || 0,
        },
        totalPagos: Number(row.total_pagos) || 0,
        montoEfectivo: Number(row.monto_efectivo) || 0,
        montoConsumosTabla: Number(row.monto_consumos_tabla) || 0,
        personalActivo: Number(row.personal_activo) || 0,
      });
    }

    if (isMissingRpcError(rpcError)) {
      console.warn(
        'rpc_reporte_resumen is not available yet; falling back to bounded query aggregation.'
      );
    } else if (rpcError) {
      console.error('Error calling rpc_reporte_resumen:', rpcError);
    }
  } catch (err) {
    console.error('Error invoking rpc_reporte_resumen:', err);
  }

  let estadiasData: Array<{
    habitacion_id?: string | null;
    monto_tiempo?: number | null;
    monto_consumos?: number | null;
    monto_total?: number | null;
    created_at?: string;
    fecha_salida?: string | null;
    estado?: string;
    comprobante_emitido?: boolean | null;
  }> = [];

  let pagosData: Array<{
    metodo?: string | null;
    monto?: number | null;
    created_at?: string;
  }> = [];

  let consumosData: Array<{
    subtotal?: number | null;
    created_at?: string;
  }> = [];

  let personalActivo = 0;

  try {
    const [estadiasFull, pagosRes, consumosRes, personalRes] = await Promise.all([
      supabase
        .from('estadias')
        .select(
          'habitacion_id, monto_tiempo, monto_consumos, monto_total, created_at, fecha_salida, estado, comprobante_emitido'
        )
        .eq('estado', 'FINALIZADA')
        .gte('created_at', startIso)
        .lte('created_at', endIso),
      supabase
        .from('pagos_estadia')
        .select('metodo, monto, created_at')
        .gte('created_at', startIso)
        .lte('created_at', endIso),
      supabase
        .from('consumos_estadia')
        .select('subtotal, created_at')
        .gte('created_at', startIso)
        .lte('created_at', endIso),
      supabase
        .from('perfiles')
        .select('id', { count: 'exact', head: true })
        .eq('activo', true),
    ]);

    if (estadiasFull.error) {
      const fallbackQuery = await supabase
        .from('estadias')
        .select('habitacion_id, monto_tiempo, monto_consumos, monto_total, created_at, fecha_salida, estado')
        .eq('estado', 'FINALIZADA')
        .gte('created_at', startIso)
        .lte('created_at', endIso);
      estadiasData = fallbackQuery.data || [];
    } else {
      estadiasData = estadiasFull.data || [];
    }

    if (!pagosRes.error && pagosRes.data) {
      pagosData = pagosRes.data;
    }

    if (!consumosRes.error && consumosRes.data) {
      consumosData = consumosRes.data;
    }

    personalActivo = personalRes.count ?? 0;
  } catch (err) {
    console.error('Error loading executive reports:', err);
  }

  const filteredEstadias = estadiasData.filter((e) =>
    matchesShiftFilter(e.fecha_salida ?? e.created_at, turno)
  );
  const filteredPagos = pagosData.filter((p) =>
    matchesShiftFilter(p.created_at, turno)
  );
  const filteredConsumos = consumosData.filter((c) =>
    matchesShiftFilter(c.created_at, turno)
  );

  const shiftTotals: Record<WorkShiftId, number> = {
    MANANA: 0,
    TARDE: 0,
    NOCHE: 0,
  };
  for (const estadia of filteredEstadias) {
    const ts = estadia.fecha_salida ?? estadia.created_at;
    const shiftId = ts ? getCurrentShift(new Date(ts)).id : 'MANANA';
    shiftTotals[shiftId] += Number(estadia.monto_total) || 0;
  }

  return buildReportResponse({
    totalEstadias: filteredEstadias.length,
    totalFacturadoEstadias: filteredEstadias.reduce(
      (acc, e) => acc + (Number(e.monto_total) || 0),
      0
    ),
    montoEstadias: filteredEstadias.reduce(
      (acc, e) => acc + (Number(e.monto_tiempo) || 0),
      0
    ),
    montoConsumosEstadias: filteredEstadias.reduce(
      (acc, e) => acc + (Number(e.monto_consumos) || 0),
      0
    ),
    comprobantesEmitidosCount: filteredEstadias.filter(
      (e) => e.comprobante_emitido === true
    ).length,
    shiftTotals,
    totalPagos: filteredPagos.reduce(
      (acc, p) => acc + (Number(p.monto) || 0),
      0
    ),
    montoEfectivo: filteredPagos
      .filter((p) => p.metodo === 'EFECTIVO')
      .reduce((acc, p) => acc + (Number(p.monto) || 0), 0),
    montoConsumosTabla: filteredConsumos.reduce(
      (acc, c) => acc + (Number(c.subtotal) || 0),
      0
    ),
    personalActivo,
  });
}
