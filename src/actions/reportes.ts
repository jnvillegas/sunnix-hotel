'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  DEFAULT_WORK_SHIFT_TIMEZONE,
  WORK_SHIFTS,
  getCurrentShift,
  type WorkShiftId,
} from '@/lib/shifts/workShifts';
import type { ReporteFiltroInput, ReportesGerencialesResponse } from '@/types';

const INGRESOS_POR_TURNO_BASE: Record<WorkShiftId, { monto: number; color: string }> = {
  MANANA: { monto: 2650000, color: '#10b981' },
  TARDE: { monto: 3480000, color: '#2563eb' },
  NOCHE: { monto: 2320000, color: '#8b5cf6' },
};

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function getTodayDateInArgentina(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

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

  // Argentina (America/Argentina/Buenos_Aires) is UTC-3 year-round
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

export async function getReportesGerencialesAction(
  filtro?: ReporteFiltroInput
): Promise<ReportesGerencialesResponse> {
  const { startIso, endIso, turno } = resolveDateRange(filtro);

  let estadiasData: Array<{
    monto_tiempo?: number | null;
    monto_consumos?: number | null;
    monto_total?: number | null;
    created_at?: string;
    fecha_salida?: string | null;
    estado?: string;
    comprobante_emitido?: boolean | null;
  }> | null = null;

  let pagosData: Array<{
    metodo?: string | null;
    monto?: number | null;
    created_at?: string;
  }> | null = null;

  let consumosData: Array<{
    subtotal?: number | null;
    created_at?: string;
  }> | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();

      const [estadiasFull, pagosRes, consumosRes] = await Promise.all([
        supabase
          .from('estadias')
          .select(
            'monto_tiempo, monto_consumos, monto_total, created_at, fecha_salida, estado, comprobante_emitido'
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
      ]);

      if (estadiasFull.error) {
        const fallbackQuery = await supabase
          .from('estadias')
          .select('monto_tiempo, monto_consumos, monto_total, created_at, fecha_salida, estado')
          .eq('estado', 'FINALIZADA')
          .gte('created_at', startIso)
          .lte('created_at', endIso);
        estadiasData = fallbackQuery.data;
      } else {
        estadiasData = estadiasFull.data;
      }

      if (!pagosRes.error) {
        pagosData = pagosRes.data;
      }

      if (!consumosRes.error) {
        consumosData = consumosRes.data;
      }
    } catch {
      // Ignore and fall back to default metrics
    }
  }

  const filteredEstadias = (estadiasData ?? []).filter((e) =>
    matchesShiftFilter(e.fecha_salida ?? e.created_at, turno)
  );
  const filteredPagos = (pagosData ?? []).filter((p) =>
    matchesShiftFilter(p.created_at, turno)
  );
  const filteredConsumos = (consumosData ?? []).filter((c) =>
    matchesShiftFilter(c.created_at, turno)
  );

  const totalEstadiasDb = filteredEstadias.length;
  const totalFacturadoEstadiasDb = filteredEstadias.reduce(
    (acc, e) => acc + (Number(e.monto_total) || 0),
    0
  );
  const totalPagosDb = filteredPagos.reduce(
    (acc, p) => acc + (Number(p.monto) || 0),
    0
  );
  const totalFacturadoDb =
    totalFacturadoEstadiasDb > 0 ? totalFacturadoEstadiasDb : totalPagosDb;

  const comprobantesEmitidosDb = filteredEstadias.filter(
    (e) => e.comprobante_emitido === true
  ).length;

  const hasFilteredData = totalEstadiasDb > 0 || totalPagosDb > 0;

  const baseIngresos = hasFilteredData ? totalFacturadoDb : 8450000;
  const baseEstadias = totalEstadiasDb > 0 ? totalEstadiasDb : 216;
  const comprobantesEmitidosCount =
    totalEstadiasDb > 0 ? comprobantesEmitidosDb : 178;
  const comprobantesPorcentaje =
    baseEstadias > 0
      ? Math.round((comprobantesEmitidosCount / baseEstadias) * 100)
      : 0;

  const shiftTotals: Record<WorkShiftId, number> = {
    MANANA: 0,
    TARDE: 0,
    NOCHE: 0,
  };
  if (totalEstadiasDb > 0) {
    for (const estadia of filteredEstadias) {
      const ts = estadia.fecha_salida ?? estadia.created_at;
      const shiftId = ts ? getCurrentShift(new Date(ts)).id : 'MANANA';
      shiftTotals[shiftId] += Number(estadia.monto_total) || 0;
    }
  }

  const ingresosPorTurno = WORK_SHIFTS.map((shift) => ({
    turnoNombre: shift.nombre,
    horario: shift.horario,
    monto:
      totalEstadiasDb > 0
        ? shiftTotals[shift.id]
        : INGRESOS_POR_TURNO_BASE[shift.id].monto,
    color: INGRESOS_POR_TURNO_BASE[shift.id].color,
  }));

  let ingresosPorConcepto = [
    {
      concepto: 'Estadías',
      monto: 5746000,
      porcentaje: 68,
      color: '#2563eb',
    },
    {
      concepto: 'Horas adicionales',
      monto: 1521000,
      porcentaje: 18,
      color: '#10b981',
    },
    {
      concepto: 'Consumos',
      monto: 676000,
      porcentaje: 8,
      color: '#8b5cf6',
    },
    {
      concepto: 'Otros servicios',
      monto: 338000,
      porcentaje: 4,
      color: '#ec4899',
    },
    {
      concepto: 'Descuentos',
      monto: 169000,
      porcentaje: 2,
      color: '#f59e0b',
    },
  ];

  if (totalEstadiasDb > 0) {
    const montoEstadias = filteredEstadias.reduce(
      (acc, e) => acc + (Number(e.monto_tiempo) || 0),
      0
    );
    const montoConsumosEstadias = filteredEstadias.reduce(
      (acc, e) => acc + (Number(e.monto_consumos) || 0),
      0
    );
    const montoConsumosTabla = filteredConsumos.reduce(
      (acc, c) => acc + (Number(c.subtotal) || 0),
      0
    );
    const montoConsumos =
      montoConsumosTabla > 0 ? montoConsumosTabla : montoConsumosEstadias;
    const totalConceptos = montoEstadias + montoConsumos;

    if (totalConceptos > 0) {
      const pctEstadias = Math.round((montoEstadias / totalConceptos) * 100);
      const pctConsumos = Math.max(0, 100 - pctEstadias);
      ingresosPorConcepto = [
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
    }
  }

  let metodosPago = [
    { metodo: 'Efectivo', monto: 4901000, porcentaje: 58 },
    { metodo: 'Tarjeta', monto: 3549000, porcentaje: 42 },
  ];

  if (totalPagosDb > 0) {
    const montoEfectivo = filteredPagos
      .filter((p) => p.metodo === 'EFECTIVO')
      .reduce((acc, p) => acc + (Number(p.monto) || 0), 0);
    const montoDigital = totalPagosDb - montoEfectivo;
    const pctEfectivo = Math.round((montoEfectivo / totalPagosDb) * 100);
    const pctDigital = Math.max(0, 100 - pctEfectivo);
    metodosPago = [
      { metodo: 'Efectivo', monto: montoEfectivo, porcentaje: pctEfectivo },
      { metodo: 'Tarjeta / Digital', monto: montoDigital, porcentaje: pctDigital },
    ];
  }

  return {
    kpis: {
      ingresos: {
        valor: baseIngresos,
        variacionPorcentaje: 12,
        esPositiva: true,
      },
      egresos: {
        valor: 2180000,
        variacionPorcentaje: 8,
        esPositiva: false,
      },
      ocupacionPromedio: {
        valor: 75,
        variacionPorcentaje: 6,
        esPositiva: true,
      },
      personalActivo: 18,
    },
    ocupacionDiaria: [
      { dia: '01/09', porcentaje: 52 },
      { dia: '05/09', porcentaje: 68 },
      { dia: '10/09', porcentaje: 78 },
      { dia: '15/09', porcentaje: 64 },
      { dia: '20/09', porcentaje: 82 },
      { dia: '25/09', porcentaje: 71 },
      { dia: '30/09', porcentaje: 79 },
    ],
    ingresosPorTurno,
    ingresosPorConcepto,
    tiempoPromedioLimpieza: {
      promedioMinutos: 12,
      variacionPorcentaje: 18,
      porCategoria: [
        { categoria: 'Swinger', minutos: 20 },
        { categoria: 'Premium', minutos: 18 },
        { categoria: 'Zen', minutos: 15 },
        { categoria: 'Superior', minutos: 13 },
        { categoria: 'Temática', minutos: 11 },
        { categoria: 'Estándar', minutos: 9 },
      ],
    },
    metodosPago,
    detalleHabitaciones: [
      {
        habitacionId: 'hab-11',
        numero: '11',
        categoria: 'Premium',
        cantidadEstadias: 28,
        tiempoPromedioStr: '2 h 10 min',
        ingresoTotal: 1320000,
        porcentajeOcupacion: 93,
      },
      {
        habitacionId: 'hab-12',
        numero: '12',
        categoria: 'Estándar',
        cantidadEstadias: 30,
        tiempoPromedioStr: '2 h 00 min',
        ingresoTotal: 1120000,
        porcentajeOcupacion: 91,
      },
      {
        habitacionId: 'hab-14',
        numero: '14',
        categoria: 'Swinger',
        cantidadEstadias: 25,
        tiempoPromedioStr: '3 h 15 min',
        ingresoTotal: 1650000,
        porcentajeOcupacion: 83,
      },
      {
        habitacionId: 'hab-18',
        numero: '18',
        categoria: 'Superior',
        cantidadEstadias: 26,
        tiempoPromedioStr: '2 h 40 min',
        ingresoTotal: 1380000,
        porcentajeOcupacion: 87,
      },
      {
        habitacionId: 'hab-21',
        numero: '21',
        categoria: 'Temática',
        cantidadEstadias: 22,
        tiempoPromedioStr: '2 h 05 min',
        ingresoTotal: 980000,
        porcentajeOcupacion: 73,
      },
      {
        habitacionId: 'hab-26',
        numero: '26',
        categoria: 'Zen',
        cantidadEstadias: 24,
        tiempoPromedioStr: '2 h 35 min',
        ingresoTotal: 1240000,
        porcentajeOcupacion: 80,
      },
    ],
    resumenComparativo: [
      {
        indicador: 'Ingresos',
        actualStr: `$ ${baseIngresos.toLocaleString('es-AR')}`,
        mesAnteriorStr: '$ 7.520.000',
        variacionStr: '↑ 12%',
        esAumento: true,
      },
      {
        indicador: 'Egresos',
        actualStr: '$ 2.180.000',
        mesAnteriorStr: '$ 2.010.000',
        variacionStr: '↑ 8%',
        esAumento: false,
      },
      {
        indicador: 'Resultado',
        actualStr: `$ ${(baseIngresos - 2180000).toLocaleString('es-AR')}`,
        mesAnteriorStr: '$ 5.510.000',
        variacionStr: '↑ 14%',
        esAumento: true,
      },
      {
        indicador: 'Ocupación promedio',
        actualStr: '75%',
        mesAnteriorStr: '69%',
        variacionStr: '↑ 6%',
        esAumento: true,
      },
      {
        indicador: 'Cantidad de estadías',
        actualStr: `${baseEstadias}`,
        mesAnteriorStr: '198',
        variacionStr: '↑ 9%',
        esAumento: true,
      },
      {
        indicador: 'Ingreso promedio por estadía',
        actualStr: `$ ${Math.round(baseIngresos / baseEstadias).toLocaleString('es-AR')}`,
        mesAnteriorStr: '$ 37.980',
        variacionStr: '↑ 3%',
        esAumento: true,
      },
      {
        indicador: 'Comprobantes emitidos (caja registradora)',
        actualStr: `${comprobantesEmitidosCount} / ${baseEstadias} (${comprobantesPorcentaje}%)`,
        mesAnteriorStr: '80%',
        variacionStr: `${comprobantesPorcentaje}%`,
        esAumento: comprobantesPorcentaje >= 80,
      },
    ],
    comprobantesEmitidos: {
      emitidos: comprobantesEmitidosCount,
      totalEstadias: baseEstadias,
      porcentaje: comprobantesPorcentaje,
    },
  };
}
