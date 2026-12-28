'use client';

import React, { useRef, useState } from 'react';
import type { ReporteFiltroInput, ReportesGerencialesResponse } from '@/types';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { getReportesGerencialesAction } from '@/actions/reportes';
import { downloadCsv } from '@/lib/utils/csv';
import { ReportsHeroBanner } from './ReportsHeroBanner';
import { ReportKPICards } from './ReportKPICards';
import { ReportTabs } from './ReportTabs';
import { ReportWidgetsGrid } from './ReportWidgetsGrid';

interface ReportsViewProps {
  initialData: ReportesGerencialesResponse;
}

type TurnoFiltroValue = NonNullable<ReporteFiltroInput['turno']>;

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

function formatDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

export function ReportsView({ initialData }: ReportsViewProps) {
  const [reportData, setReportData] = useState<ReportesGerencialesResponse>(initialData);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('resumen');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [turnoFiltro, setTurnoFiltro] = useState<TurnoFiltroValue>('TODOS');
  const [fechaDesde, setFechaDesde] = useState<string>(() => getTodayDateInArgentina());
  const [fechaHasta, setFechaHasta] = useState<string>(() => getTodayDateInArgentina());

  const requestSeqRef = useRef(0);

  const fetchFilteredReport = async (
    nextDesde: string,
    nextHasta: string,
    nextTurno: TurnoFiltroValue
  ) => {
    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    try {
      const updated = await getReportesGerencialesAction({
        fechaDesde: nextDesde,
        fechaHasta: nextHasta,
        turno: nextTurno,
      });
      if (seq === requestSeqRef.current) {
        setReportData(updated);
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleFechaDesdeChange = (val: string) => {
    setFechaDesde(val);
    const normalizedHasta = val > fechaHasta ? val : fechaHasta;
    if (normalizedHasta !== fechaHasta) {
      setFechaHasta(normalizedHasta);
    }
    void fetchFilteredReport(val, normalizedHasta, turnoFiltro);
  };

  const handleFechaHastaChange = (val: string) => {
    setFechaHasta(val);
    const normalizedDesde = val < fechaDesde ? val : fechaDesde;
    if (normalizedDesde !== fechaDesde) {
      setFechaDesde(normalizedDesde);
    }
    void fetchFilteredReport(normalizedDesde, val, turnoFiltro);
  };

  const handleTurnoChange = (val: TurnoFiltroValue) => {
    setTurnoFiltro(val);
    void fetchFilteredReport(fechaDesde, fechaHasta, val);
  };

  const fechaRangoLabel = `${formatDisplayDate(fechaDesde)} - ${formatDisplayDate(fechaHasta)}`;

  const handleExportCSV = () => {
    const { kpis, ingresosPorTurno, ingresosPorConcepto, detalleHabitaciones, resumenComparativo } =
      reportData;

    const headers = ['Sección', 'Indicador / Concepto', 'Detalle 1', 'Detalle 2', 'Detalle 3', 'Detalle 4'];
    const rows: Array<Array<unknown>> = [
      ['REPORTE', 'SUNNIX HOTEL - REPORTE GERENCIAL', `Período: ${fechaRangoLabel}`, `Emisión: ${new Date().toLocaleDateString('es-AR')}`, '', ''],
      ['KPI', 'Ingresos del período', `$ ${kpis.ingresos.valor.toLocaleString('es-AR')}`, `+${kpis.ingresos.variacionPorcentaje}% vs mes anterior`, '', ''],
      ['KPI', 'Egresos del período', `$ ${kpis.egresos.valor.toLocaleString('es-AR')}`, `+${kpis.egresos.variacionPorcentaje}% vs mes anterior`, '', ''],
      ['KPI', 'Ocupación promedio', `${kpis.ocupacionPromedio.valor}%`, `+${kpis.ocupacionPromedio.variacionPorcentaje}% vs mes anterior`, '', ''],
      ['KPI', 'Personal activo', kpis.personalActivo, '', '', ''],
      ...ingresosPorTurno.map((t) => [
        'INGRESOS_POR_TURNO',
        t.turnoNombre,
        t.horario,
        `$ ${t.monto.toLocaleString('es-AR')}`,
        '',
        '',
      ]),
      ...ingresosPorConcepto.map((c) => [
        'INGRESOS_POR_CONCEPTO',
        c.concepto,
        `$ ${c.monto.toLocaleString('es-AR')}`,
        `${c.porcentaje}%`,
        '',
        '',
      ]),
      ...detalleHabitaciones.map((h) => [
        'HABITACION',
        `Hab. ${h.numero}`,
        h.categoria,
        `${h.cantidadEstadias} estadías`,
        h.tiempoPromedioStr,
        `$ ${h.ingresoTotal.toLocaleString('es-AR')} (${h.porcentajeOcupacion}%)`,
      ]),
      ...resumenComparativo.map((r) => [
        'COMPARATIVO',
        r.indicador,
        r.actualStr,
        r.mesAnteriorStr,
        r.variacionStr,
        '',
      ]),
    ];

    downloadCsv(
      `sunnix_reporte_gerencial_${fechaDesde}_${fechaHasta}.csv`,
      headers,
      rows,
      ';'
    );
  };

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner with Suite Photo, Search, Filters & CSV Export */}
      <ReportsHeroBanner
        fechaDesde={fechaDesde}
        fechaHasta={fechaHasta}
        onFechaDesdeChange={handleFechaDesdeChange}
        onFechaHastaChange={handleFechaHastaChange}
        isLoading={isLoading}
        onExport={handleExportCSV}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        turnoFiltro={turnoFiltro}
        onTurnoChange={handleTurnoChange}
      />

      {/* 4 Top KPI Cards */}
      <ReportKPICards kpis={reportData.kpis} />

      {/* Sub-navigation Tabs */}
      <ReportTabs activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Bento Grid Analytical Widgets */}
      <ReportWidgetsGrid data={reportData} />
    </div>
  );
}
