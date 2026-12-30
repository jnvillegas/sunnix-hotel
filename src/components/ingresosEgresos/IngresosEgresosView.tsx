'use client';

import React, { useState, useMemo, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { getIngresosEgresosAction } from '@/actions/ingresosEgresos';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import type {
  IngresosEgresosPageData,
  IngresosEgresosPeriodo,
  MovimientoFinancieroItem,
} from '@/types';
import { downloadCsv } from '@/lib/utils/csv';
import { IngresosEgresosHeroHeader } from './IngresosEgresosHeroHeader';
import { IngresosEgresosKPICards } from './IngresosEgresosKPICards';
import { IngresosEgresosFilterBar } from './IngresosEgresosFilterBar';
import { IngresosEgresosTable } from './IngresosEgresosTable';
import { RegistrarMovimientoFinancieroModal } from './RegistrarMovimientoFinancieroModal';

interface IngresosEgresosViewProps {
  initialData: IngresosEgresosPageData;
}

function getCurrentPeriodoInArgentina(): IngresosEgresosPeriodo {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);

  return {
    year: Number.isInteger(year) ? year : now.getFullYear(),
    month: Number.isInteger(month) && month >= 1 && month <= 12
      ? month
      : now.getMonth() + 1,
  };
}

const DEFAULT_LOAD_ERROR =
  'No se pudieron cargar los movimientos del período seleccionado. Intente nuevamente.';

export function IngresosEgresosView({ initialData }: IngresosEgresosViewProps) {
  const [data, setData] = useState<IngresosEgresosPageData>(initialData);
  const [selectedPeriodo, setSelectedPeriodo] = useState<IngresosEgresosPeriodo>(
    initialData.periodo
  );
  const [isLoadingMonth, setIsLoadingMonth] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(
    initialData.error ?? null
  );
  const [filtroTipo, setFiltroTipo] = useState<string>('ALL');
  const [filtroCategoria, setFiltroCategoria] = useState<string>('ALL');
  const [filtroMedioPago, setFiltroMedioPago] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const requestIdRef = useRef<number>(0);
  const displayedPeriodoRef = useRef<IngresosEgresosPeriodo>(initialData.periodo);

  const fetchPeriodoData = async (nextPeriodo: IngresosEgresosPeriodo) => {
    const requestId = ++requestIdRef.current;
    setIsLoadingMonth(true);
    setLoadError(null);
    try {
      const nextData = await getIngresosEgresosAction(nextPeriodo);
      if (requestId !== requestIdRef.current) return;

      if (nextData.error) {
        setSelectedPeriodo(displayedPeriodoRef.current);
        setLoadError(nextData.error);
        return;
      }

      displayedPeriodoRef.current = nextData.periodo;
      setData(nextData);
      setSelectedPeriodo(nextData.periodo);
      setLoadError(null);
    } catch (error) {
      console.error('Error loading monthly treasury movements:', error);
      if (requestId === requestIdRef.current) {
        setSelectedPeriodo(displayedPeriodoRef.current);
        setLoadError(DEFAULT_LOAD_ERROR);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoadingMonth(false);
      }
    }
  };

  const handlePreviousMonth = () => {
    const nextPeriodo: IngresosEgresosPeriodo =
      selectedPeriodo.month === 1
        ? { year: selectedPeriodo.year - 1, month: 12 }
        : { year: selectedPeriodo.year, month: selectedPeriodo.month - 1 };

    setSelectedPeriodo(nextPeriodo);
    void fetchPeriodoData(nextPeriodo);
  };

  const handleNextMonth = () => {
    const nextPeriodo: IngresosEgresosPeriodo =
      selectedPeriodo.month === 12
        ? { year: selectedPeriodo.year + 1, month: 1 }
        : { year: selectedPeriodo.year, month: selectedPeriodo.month + 1 };

    setSelectedPeriodo(nextPeriodo);
    void fetchPeriodoData(nextPeriodo);
  };

  // Filtered movements
  const movimientosFiltrados = useMemo(() => {
    return data.movimientos.filter((m) => {
      // Tipo filter
      if (filtroTipo !== 'ALL' && m.tipo !== filtroTipo) {
        return false;
      }

      // Categoria filter
      if (filtroCategoria !== 'ALL' && m.categoria !== filtroCategoria) {
        return false;
      }

      // Medio pago filter
      if (filtroMedioPago !== 'ALL' && m.medioPago !== filtroMedioPago) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchConcepto = m.concepto.toLowerCase().includes(query);
        const matchComp = (m.comprobanteNumero || '').toLowerCase().includes(query);
        const matchHab = (m.habitacionNumero || '').toLowerCase().includes(query);
        const matchUser = m.usuarioNombre.toLowerCase().includes(query);
        const matchCat = m.categoriaNombre.toLowerCase().includes(query);

        if (!matchConcepto && !matchComp && !matchHab && !matchUser && !matchCat) {
          return false;
        }
      }

      return true;
    });
  }, [data.movimientos, filtroTipo, filtroCategoria, filtroMedioPago, searchQuery]);

  // Handle new movement added: apply optimistic update only if viewing the current month,
  // then sync with server for the active period.
  const handleSuccessMovimiento = (nuevo: MovimientoFinancieroItem) => {
    const currentPeriodo = getCurrentPeriodoInArgentina();
    const isViewingCurrentMonth =
      selectedPeriodo.year === currentPeriodo.year &&
      selectedPeriodo.month === currentPeriodo.month;

    if (isViewingCurrentMonth) {
      setData((prev) => {
        const updatedMovimientos = [nuevo, ...prev.movimientos];

        const nuevoIngresos =
          nuevo.tipo === 'INGRESO'
            ? prev.kpis.totalIngresos + nuevo.monto
            : prev.kpis.totalIngresos;

        const nuevoEgresos =
          nuevo.tipo === 'EGRESO'
            ? prev.kpis.totalEgresos + nuevo.monto
            : prev.kpis.totalEgresos;

        const balanceNeto = nuevoIngresos - nuevoEgresos;
        const margenOperativo =
          nuevoIngresos > 0
            ? Number(((balanceNeto / nuevoIngresos) * 100).toFixed(1))
            : 0;

        return {
          ...prev,
          kpis: {
            ...prev.kpis,
            totalIngresos: nuevoIngresos,
            totalEgresos: nuevoEgresos,
            balanceNeto,
            margenOperativo,
          },
          movimientos: updatedMovimientos,
        };
      });
    }

    void fetchPeriodoData(selectedPeriodo);
  };

  // Export CSV (hardened against CSV Formula Injection)
  const handleExportCSV = () => {
    const headers = [
      'Fecha',
      'Hora',
      'Tipo',
      'Categoría',
      'Concepto',
      'Habitación',
      'Comprobante',
      'Medio de Pago',
      'Operador',
      'Monto',
    ];

    const rows = movimientosFiltrados.map((m) => [
      m.fechaStr,
      m.horaStr,
      m.tipo,
      m.categoriaNombre,
      m.concepto,
      m.habitacionNumero || '',
      m.comprobanteNumero || '',
      m.medioPago,
      m.usuarioNombre,
      m.tipo === 'INGRESO' ? m.monto : -m.monto,
    ]);

    const monthSlug = `${selectedPeriodo.year}-${String(selectedPeriodo.month).padStart(2, '0')}`;
    downloadCsv(`reporte_ingresos_egresos_${monthSlug}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <IngresosEgresosHeroHeader
        onOpenNuevoMovimiento={() => setIsModalOpen(true)}
        onExportCSV={handleExportCSV}
      />

      {/* KPI Cards */}
      <IngresosEgresosKPICards kpis={data.kpis} />

      {/* Filter Bar */}
      <IngresosEgresosFilterBar
        selectedPeriodo={selectedPeriodo}
        onPreviousMonth={handlePreviousMonth}
        onNextMonth={handleNextMonth}
        isLoadingMonth={isLoadingMonth}
        filtroTipo={filtroTipo}
        onFiltroTipoChange={setFiltroTipo}
        filtroCategoria={filtroCategoria}
        onFiltroCategoriaChange={setFiltroCategoria}
        filtroMedioPago={filtroMedioPago}
        onFiltroMedioPagoChange={setFiltroMedioPago}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {loadError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Table */}
      <div className={isLoadingMonth ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <IngresosEgresosTable movimientos={movimientosFiltrados} />
      </div>

      {/* Modal */}
      <RegistrarMovimientoFinancieroModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleSuccessMovimiento}
      />
    </div>
  );
}
