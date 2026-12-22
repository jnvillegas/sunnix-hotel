'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { WORK_SHIFTS, type WorkShiftId } from '@/lib/shifts/workShifts';
import type { ReporteFiltroInput, ReportesGerencialesResponse } from '@/types';

const INGRESOS_POR_TURNO_BASE: Record<WorkShiftId, { monto: number; color: string }> = {
  MANANA: { monto: 2650000, color: '#10b981' },
  TARDE: { monto: 3480000, color: '#2563eb' },
  NOCHE: { monto: 2320000, color: '#8b5cf6' },
};

export async function getReportesGerencialesAction(
  filtro?: ReporteFiltroInput
): Promise<ReportesGerencialesResponse> {
  let estadiasData: Array<{
    monto_tiempo?: number | null;
    monto_consumos?: number | null;
    monto_total?: number | null;
    created_at?: string;
    estado?: string;
    comprobante_emitido?: boolean | null;
  }> | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const fullQuery = await supabase
        .from('estadias')
        .select('monto_tiempo, monto_consumos, monto_total, created_at, estado, comprobante_emitido')
        .eq('estado', 'FINALIZADA');

      if (fullQuery.error) {
        const fallbackQuery = await supabase
          .from('estadias')
          .select('monto_tiempo, monto_consumos, monto_total, created_at, estado')
          .eq('estado', 'FINALIZADA');
        estadiasData = fallbackQuery.data;
      } else {
        estadiasData = fullQuery.data;
      }
    } catch {
      // Ignore and use default metrics
    }
  }

    const totalEstadiasDb = estadiasData?.length || 0;
    const totalFacturadoDb =
      estadiasData?.reduce((acc, e) => acc + (Number(e.monto_total) || 0), 0) || 0;
    const comprobantesEmitidosDb =
      estadiasData?.filter((e) => e.comprobante_emitido === true).length || 0;

    const baseIngresos = totalFacturadoDb > 0 ? totalFacturadoDb : 8450000;
    const baseEstadias = totalEstadiasDb > 0 ? totalEstadiasDb : 216;
    const comprobantesEmitidosCount =
      totalEstadiasDb > 0 ? comprobantesEmitidosDb : 178;
    const comprobantesPorcentaje =
      baseEstadias > 0 ? Math.round((comprobantesEmitidosCount / baseEstadias) * 100) : 0;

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
      ingresosPorTurno: WORK_SHIFTS.map((shift) => ({
        turnoNombre: shift.nombre,
        horario: shift.horario,
        monto: INGRESOS_POR_TURNO_BASE[shift.id].monto,
        color: INGRESOS_POR_TURNO_BASE[shift.id].color,
      })),
      ingresosPorConcepto: [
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
      ],
      tiempoPromedioLimpieza: {
        promedioMinutos: 12,
        variacionPorcentaje: 18,
        porCategoria: [
          { categoria: 'Suite', minutos: 18 },
          { categoria: 'Premium', minutos: 14 },
          { categoria: 'Estándar', minutos: 10 },
          { categoria: 'Económica', minutos: 8 },
        ],
      },
      metodosPago: [
        { metodo: 'Efectivo', monto: 4901000, porcentaje: 58 },
        { metodo: 'Tarjeta', monto: 3549000, porcentaje: 42 },
      ],
      detalleHabitaciones: [
        {
          habitacionId: 'hab-101',
          numero: '101',
          categoria: 'Estándar',
          cantidadEstadias: 28,
          tiempoPromedioStr: '2 h 10 min',
          ingresoTotal: 1120000,
          porcentajeOcupacion: 93,
        },
        {
          habitacionId: 'hab-102',
          numero: '102',
          categoria: 'Suite',
          cantidadEstadias: 25,
          tiempoPromedioStr: '3 h 15 min',
          ingresoTotal: 1450000,
          porcentajeOcupacion: 83,
        },
        {
          habitacionId: 'hab-103',
          numero: '103',
          categoria: 'Premium',
          cantidadEstadias: 26,
          tiempoPromedioStr: '2 h 40 min',
          ingresoTotal: 1380000,
          porcentajeOcupacion: 87,
        },
        {
          habitacionId: 'hab-104',
          numero: '104',
          categoria: 'Estándar',
          cantidadEstadias: 22,
          tiempoPromedioStr: '2 h 05 min',
          ingresoTotal: 980000,
          porcentajeOcupacion: 73,
        },
        {
          habitacionId: 'hab-105',
          numero: '105',
          categoria: 'Premium',
          cantidadEstadias: 24,
          tiempoPromedioStr: '2 h 35 min',
          ingresoTotal: 1320000,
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
