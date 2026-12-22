'use client';

import React, { useRef, useState } from 'react';
import type { ReporteFiltroInput, ReportesGerencialesResponse } from '@/types';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { getReportesGerencialesAction } from '@/actions/reportes';
import { ReportsHeroBanner } from './ReportsHeroBanner';
import { ReportKPICards } from './ReportKPICards';
import { ReportTabs } from './ReportTabs';
import { ReportWidgetsGrid } from './ReportWidgetsGrid';

interface ReportsViewProps {
  initialData: ReportesGerencialesResponse;
}

type TurnoFiltroValue = NonNullable<ReporteFiltroInput['turno']>;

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

    const lines: string[] = [];

    // Header
    lines.push('SUNNIX HOTEL - REPORTE GERENCIAL Y BALANCE MENSUAL');
    lines.push(`Período:;${fechaRangoLabel}`);
    lines.push(`Fecha de Emisión:;${new Date().toLocaleDateString('es-AR')}`);
    lines.push('');

    // KPIs
    lines.push('MÉTRICAS CLAVE (KPIS)');
    lines.push(`Ingresos del período:;$ ${kpis.ingresos.valor.toLocaleString('es-AR')};+${kpis.ingresos.variacionPorcentaje}% vs mes anterior`);
    lines.push(`Egresos del período:;$ ${kpis.egresos.valor.toLocaleString('es-AR')};+${kpis.egresos.variacionPorcentaje}% vs mes anterior`);
    lines.push(`Ocupación promedio:;${kpis.ocupacionPromedio.valor}%;+${kpis.ocupacionPromedio.variacionPorcentaje}% vs mes anterior`);
    lines.push(`Personal activo:;${kpis.personalActivo}`);
    lines.push('');

    // Ingresos por Turno
    lines.push('DISTRIBUCIÓN DE INGRESOS POR TURNO');
    lines.push('Turno;Horario;Recaudación');
    ingresosPorTurno.forEach((t) => {
      lines.push(`${t.turnoNombre};${t.horario};$ ${t.monto.toLocaleString('es-AR')}`);
    });
    lines.push('');

    // Ingresos por Concepto
    lines.push('INGRESOS POR CONCEPTO');
    lines.push('Concepto;Monto;Participación');
    ingresosPorConcepto.forEach((c) => {
      lines.push(`${c.concepto};$ ${c.monto.toLocaleString('es-AR')};${c.porcentaje}%`);
    });
    lines.push('');

    // Detalle por Habitación
    lines.push('RENDIMIENTO POR HABITACIÓN');
    lines.push('Habitación;Categoría;Estadías;Tiempo Promedio;Facturación;Ocupación');
    detalleHabitaciones.forEach((h) => {
      lines.push(
        `${h.numero};${h.categoria};${h.cantidadEstadias};${h.tiempoPromedioStr};$ ${h.ingresoTotal.toLocaleString('es-AR')};${h.porcentajeOcupacion}%`
      );
    });
    lines.push('');

    // Resumen Comparativo
    lines.push('RESUMEN COMPARATIVO DEL PERÍODO');
    lines.push('Indicador;Mes Actual;Mes Anterior;Variación');
    resumenComparativo.forEach((r) => {
      lines.push(`${r.indicador};${r.actualStr};${r.mesAnteriorStr};${r.variacionStr}`);
    });

    const csvContent = '\uFEFF' + lines.join('\n'); // Add BOM for Excel UTF-8 compatibility
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sunnix_reporte_gerencial_${fechaDesde}_${fechaHasta}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
