'use client';

import React, { useId, useRef, useState } from 'react';
import {
  Receipt,
  ArrowRightLeft,
  BedDouble,
  CheckCircle2,
  Clock,
  CircleAlert,
  Coins,
  Trash2,
  Loader2,
} from 'lucide-react';
import type {
  CajaPorTurnoData,
  CierreCajaPdfResumen,
  EditarMovimientoManualInput,
  MovimientoCajaItem,
  RegistrarMovimientoManualInput,
} from '@/types';
import type { CierreCajaPdfData } from '@/lib/pdf/cierreCajaPdf';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { CajaTurnoHeroHeader } from './CajaTurnoHeroHeader';
import { TurnoSelectorCards } from './TurnoSelectorCards';
import { MovimientosTable, type FiltroTipoMovimiento } from './MovimientosTable';
import { EstadoCajaPanel } from './EstadoCajaPanel';
import { CajaAnalyticsWidgets } from './CajaAnalyticsWidgets';
import { RegistrarMovimientoModal } from './RegistrarMovimientoModal';
import {
  actualizarObservacionesCajaAction,
  actualizarSaldoInicialAction,
  editarMovimientoManualAction,
  eliminarMovimientoManualAction,
  getCajaPorTurnoAction,
  registrarMovimientoManualAction,
} from '@/actions/cajaTurno';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

interface CajaTurnoViewProps {
  initialData: CajaPorTurnoData;
}

const CHECK_IN_TIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function formatCheckInTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return CHECK_IN_TIME_FORMATTER.format(parsed);
}

function buildPdfDataFromResumen(resumen: CierreCajaPdfResumen): CierreCajaPdfData {
  return {
    hotelNombre: resumen.hotelNombre,
    cajaSesionId: resumen.cajaSesionId,
    cajeroNombre: resumen.cajeroNombre,
    turnoNombre: resumen.turnoNombre,
    fechaApertura: resumen.fechaAperturaIso,
    fechaCierre: resumen.fechaCierreIso,
    saldoInicial: resumen.saldoInicial,
    totalIngresosEfectivo: resumen.totalIngresosEfectivo,
    totalEgresosEfectivo: resumen.totalEgresosEfectivo,
    totalIngresosTarjeta: resumen.totalIngresosTarjeta,
    totalEgresosTarjeta: resumen.totalEgresosTarjeta,
    totalIngresos: resumen.totalIngresos,
    totalEgresos: resumen.totalEgresos,
    montoDeclaradoEfectivo: resumen.montoDeclaradoEfectivo,
    saldoProximoTurno: resumen.saldoProximoTurno,
    efectivoRetiroSobre: resumen.efectivoRetiroSobre,
    totalVouchersTarjetas: resumen.totalVouchersTarjetas,
    mostrarConciliacionSistema: resumen.mostrarConciliacionSistema,
    montoSistemaEfectivo: resumen.montoSistemaEfectivo,
    diferenciaEfectivo: resumen.diferenciaEfectivo,
    movimientos: resumen.movimientos.map((m) => ({
      horaStr: m.horaStr,
      tipo: m.tipo,
      concepto: m.concepto,
      habitacionNumero: m.habitacionNumero,
      medioPago: m.medioPago,
      importe: m.importe ?? 0,
    })),
    pasePosta: resumen.pasePosta,
    observaciones: resumen.observaciones,
  };
}

export function CajaTurnoView({ initialData }: CajaTurnoViewProps) {
  const saldoInputId = useId();
  const saldoErrorId = useId();
  const movimientosSectionRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<CajaPorTurnoData>(initialData);
  const [selectedTurnoId, setSelectedTurnoId] = useState<string>(
    initialData.turnoActivoId
  );
  const [observaciones, setObservaciones] = useState(initialData.observaciones);
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipoMovimiento>('TODOS');

  // Create / Edit movement modal
  const [modalMode, setModalMode] = useState<'NONE' | 'INGRESO' | 'EGRESO' | 'EDIT'>('NONE');
  const [movimientoToEdit, setMovimientoToEdit] = useState<MovimientoCajaItem | null>(null);

  // Delete confirmation dialog
  const [movimientoToDelete, setMovimientoToDelete] = useState<MovimientoCajaItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit Saldo Inicial dialog (ADMIN only)
  const [isEditSaldoOpen, setIsEditSaldoOpen] = useState(false);
  const [saldoInicialInput, setSaldoInicialInput] = useState('');
  const [saldoError, setSaldoError] = useState<string | null>(null);
  const [isSavingSaldo, setIsSavingSaldo] = useState(false);

  // Observaciones feedback
  const [isSavingObs, setIsSavingObs] = useState(false);
  const [obsFeedback, setObsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Global action banner
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const selectedTurno =
    data.turnos.find((t) => t.id === selectedTurnoId) || data.turnos[0];

  const isCajaAbierta = data.esCajaAbierta;
  const canEditManualMovements = Boolean(data.puedeEditarMovimientos) && isCajaAbierta;
  const canManageAdminActions = data.esAdmin && isCajaAbierta;

  const conciliacionTurno = data.conciliacionTurno;
  const totalSaldoTraspasado = conciliacionTurno
    ? conciliacionTurno.habitacionesEnCurso.reduce(
        (sum, item) => sum + (Number(item.saldo_pendiente) || 0),
        0
      )
    : 0;

  const comprobantesResumen = data.comprobantesResumen
    ? {
        ...data.comprobantesResumen,
        sinEmitir: Math.max(
          0,
          data.comprobantesResumen.totalEstadias - data.comprobantesResumen.emitidos
        ),
      }
    : null;

  const showBanner = (type: 'success' | 'error', text: string) => {
    setActionBanner({ type, text });
    window.setTimeout(() => {
      setActionBanner((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const refreshCajaData = async () => {
    const fresh = await getCajaPorTurnoAction(selectedTurnoId);
    setData(fresh);
    setObservaciones(fresh.observaciones);
  };

  const handleConfirmMovimiento = async (input: RegistrarMovimientoManualInput) => {
    const res = await registrarMovimientoManualAction(input);
    if (!res.success) {
      throw new Error(res.error || 'No se pudo registrar el movimiento.');
    }
    await refreshCajaData();
    showBanner('success', res.message || 'Movimiento registrado correctamente.');
  };

  const handleConfirmEditMovimiento = async (input: EditarMovimientoManualInput) => {
    const res = await editarMovimientoManualAction(input);
    if (!res.success) {
      throw new Error(res.error || 'No se pudo actualizar el movimiento.');
    }
    await refreshCajaData();
    showBanner('success', res.message || 'Movimiento actualizado correctamente.');
  };

  const handleConfirmDeleteMovimiento = async () => {
    if (!movimientoToDelete) return;
    setIsDeleting(true);
    try {
      const res = await eliminarMovimientoManualAction(movimientoToDelete.id);
      if (!res.success) {
        showBanner('error', res.error || 'No se pudo eliminar el movimiento.');
        return;
      }
      setMovimientoToDelete(null);
      await refreshCajaData();
      showBanner('success', res.message || 'Movimiento eliminado correctamente.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenEditSaldoModal = () => {
    setSaldoInicialInput(String(data.saldoInicial));
    setSaldoError(null);
    setIsEditSaldoOpen(true);
  };

  const handleSaveSaldoInicial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.cajaSesionId) return;

    const parsed = Number(saldoInicialInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 0) {
      setSaldoError('Ingrese un saldo inicial válido mayor o igual a 0.');
      return;
    }

    setSaldoError(null);
    setIsSavingSaldo(true);
    try {
      const res = await actualizarSaldoInicialAction({
        cajaSesionId: data.cajaSesionId,
        montoInicial: parsed,
      });
      if (!res.success) {
        setSaldoError(res.error || 'No se pudo actualizar el saldo inicial.');
        return;
      }
      setIsEditSaldoOpen(false);
      await refreshCajaData();
      showBanner('success', res.message || 'Saldo inicial actualizado correctamente.');
    } finally {
      setIsSavingSaldo(false);
    }
  };

  const handleGuardarObservaciones = async () => {
    if (!data.cajaSesionId || !data.puedeEditarObservaciones) return;
    setIsSavingObs(true);
    setObsFeedback(null);
    try {
      const res = await actualizarObservacionesCajaAction({
        cajaSesionId: data.cajaSesionId,
        observaciones,
      });
      if (!res.success) {
        setObsFeedback({
          type: 'error',
          text: res.error || 'No se pudieron guardar las observaciones.',
        });
        return;
      }
      setData((prev) => ({ ...prev, observaciones: observaciones.trim() }));
      setObsFeedback({
        type: 'success',
        text: res.message || 'Observaciones guardadas correctamente.',
      });
      window.setTimeout(() => {
        setObsFeedback(null);
      }, 3000);
    } finally {
      setIsSavingObs(false);
    }
  };

  const scrollToMovimientosWithFilter = (tipo: FiltroTipoMovimiento) => {
    setFiltroTipo(tipo);
    movimientosSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleAbrirPdfCierre = async () => {
    if (!data.esCajaCerrada || !data.cierrePdfResumen) return;
    setIsGeneratingPdf(true);
    try {
      const { openCierreCajaPdf } = await import('@/lib/pdf/cierreCajaPdf');
      const result = openCierreCajaPdf(buildPdfDataFromResumen(data.cierrePdfResumen));
      if (!result.opened && result.downloaded) {
        showBanner(
          'success',
          `El navegador bloqueó la nueva pestaña. El PDF (${result.filename}) se descargó automáticamente.`
        );
      }
    } catch (err) {
      console.error('Error generating closing PDF:', err);
      showBanner('error', 'No se pudo generar el PDF de cierre. Intente nuevamente.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDescargarPdfCierre = async () => {
    if (!data.esCajaCerrada || !data.cierrePdfResumen) return;
    setIsGeneratingPdf(true);
    try {
      const { downloadCierreCajaPdf } = await import('@/lib/pdf/cierreCajaPdf');
      const filename = downloadCierreCajaPdf(buildPdfDataFromResumen(data.cierrePdfResumen));
      showBanner('success', `Comprobante descargado: ${filename}`);
    } catch (err) {
      console.error('Error downloading closing PDF:', err);
      showBanner('error', 'No se pudo descargar el PDF de cierre. Intente nuevamente.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Header with Navigation to History */}
      <CajaTurnoHeroHeader showHistorialLink={data.esAdmin} />

      {actionBanner && (
        <div
          role={actionBanner.type === 'error' ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            actionBanner.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
              : 'bg-red-500/10 border-red-500/25 text-red-700 dark:text-red-400'
          }`}
        >
          {actionBanner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <CircleAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{actionBanner.text}</span>
        </div>
      )}

      {/* 3 Shifts Selector Cards */}
      <TurnoSelectorCards
        turnos={data.turnos}
        selectedTurnoId={selectedTurnoId}
        onSelectTurno={(id) => setSelectedTurnoId(id)}
      />

      {/* Master 2-Columns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (8 cols): Movements Table & Analytics Widgets */}
        <div className="lg:col-span-8 space-y-5">
          <div ref={movimientosSectionRef} className="scroll-mt-20">
            <MovimientosTable
              movimientos={data.movimientos}
              aperturaHora={data.aperturaHora}
              responsableNombre={data.responsableNombre}
              observaciones={data.observaciones}
              turnoNombre={selectedTurno.nombre}
              cajaAbierta={isCajaAbierta}
              filtroTipo={filtroTipo}
              onFiltroTipoChange={setFiltroTipo}
              canEditMovements={canEditManualMovements}
              canDeleteMovements={canManageAdminActions}
              onOpenIngresoModal={() => {
                setMovimientoToEdit(null);
                setModalMode('INGRESO');
              }}
              onOpenEgresoModal={() => {
                setMovimientoToEdit(null);
                setModalMode('EGRESO');
              }}
              onEditMovimiento={(mov) => {
                setMovimientoToEdit(mov);
                setModalMode('EDIT');
              }}
              onDeleteMovimiento={(mov) => setMovimientoToDelete(mov)}
            />
          </div>

          <CajaAnalyticsWidgets
            resumenMediosPago={data.resumenMediosPago}
            resumenConceptos={data.resumenConceptos}
          />

          {comprobantesResumen && (
            <Card className="rounded-2xl border border-border ring-0 bg-card p-5 shadow-sm gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="text-sm font-bold text-card-foreground tracking-tight">
                    Comprobantes emitidos (caja registradora externa)
                  </h4>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[11px] font-mono font-bold ${
                    comprobantesResumen.porcentaje >= 80
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                  }`}
                >
                  {comprobantesResumen.porcentaje}% emitidos
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                  <div className="text-lg font-extrabold font-mono text-emerald-700 dark:text-emerald-400">
                    {comprobantesResumen.emitidos}
                  </div>
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                    Emitidos
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    comprobantesResumen.sinEmitir > 0
                      ? 'bg-amber-500/10 border-amber-500/25'
                      : 'bg-muted/50 border-border'
                  }`}
                >
                  <div
                    className={`text-lg font-extrabold font-mono ${
                      comprobantesResumen.sinEmitir > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-foreground'
                    }`}
                  >
                    {comprobantesResumen.sinEmitir}
                  </div>
                  <div
                    className={`text-[11px] font-medium mt-0.5 ${
                      comprobantesResumen.sinEmitir > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Sin emitir
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25">
                  <div className="text-lg font-extrabold font-mono text-blue-700 dark:text-blue-400">
                    {comprobantesResumen.totalEstadias}
                  </div>
                  <div className="text-[11px] font-medium text-blue-700 dark:text-blue-400 mt-0.5">
                    Total estadías
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      comprobantesResumen.porcentaje >= 80
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, comprobantesResumen.porcentaje))}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Seguimiento informativo de comprobantes emitidos por caja registradora externa sobre las estadías finalizadas del turno.
                </p>
              </div>
            </Card>
          )}

          {conciliacionTurno && (
            <Card className="rounded-2xl border border-border ring-0 bg-card p-5 shadow-sm gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h4 className="text-sm font-bold text-card-foreground tracking-tight">
                    Conciliación del turno / Pase de posta
                  </h4>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[11px] font-semibold ${
                    conciliacionTurno.esTurnoCerrado
                      ? 'bg-muted text-muted-foreground border-border'
                      : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25'
                  }`}
                >
                  {conciliacionTurno.esTurnoCerrado
                    ? 'Turno cerrado · Traspaso sellado'
                    : 'Turno en curso'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Habitaciones cobradas
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Estadías finalizadas en este turno
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400">
                    {conciliacionTurno.habitacionesCobradas}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <BedDouble className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                        {conciliacionTurno.esTurnoCerrado
                          ? 'Habitaciones traspasadas'
                          : 'Habitaciones ocupadas / a traspasar'}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        Saldo pendiente: $ {totalSaldoTraspasado.toLocaleString('es-AR')}
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-extrabold font-mono text-blue-700 dark:text-blue-400">
                    {conciliacionTurno.habitacionesEnCurso.length}
                  </div>
                </div>
              </div>

              {conciliacionTurno.habitacionesEnCurso.length === 0 ? (
                <div className="py-4 px-3 rounded-xl bg-muted/50 border border-border text-center text-xs text-muted-foreground">
                  No hay habitaciones ocupadas ni traspasadas en este turno.
                </div>
              ) : (
                <Table className="text-xs">
                  <TableHeader className="bg-muted/60 [&_tr]:border-border">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="py-2.5 px-3 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                        Habitación
                      </TableHead>
                      <TableHead className="py-2.5 px-3 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                        Categoría
                      </TableHead>
                      <TableHead className="py-2.5 px-3 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                        Ingreso
                      </TableHead>
                      <TableHead className="py-2.5 px-3 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider text-right">
                        Saldo pendiente
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {conciliacionTurno.habitacionesEnCurso.map((hab) => (
                      <TableRow
                        key={hab.estadia_id}
                        className="border-border hover:bg-muted/40"
                      >
                        <TableCell className="py-2.5 px-3 font-mono font-bold text-foreground">
                          Hab. {hab.habitacion_numero}
                        </TableCell>
                        <TableCell className="py-2.5 px-3 text-foreground/80">
                          {hab.categoria}
                        </TableCell>
                        <TableCell className="py-2.5 px-3 font-mono text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            {formatCheckInTime(hab.fecha_ingreso)}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 px-3 font-mono font-bold text-right text-amber-700 dark:text-amber-400">
                          $ {Number(hab.saldo_pendiente || 0).toLocaleString('es-AR')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          )}
        </div>

        {/* Right Column (4 cols): Shift Cash Balance & Final Close CTA */}
        <div className="lg:col-span-4 sticky top-20">
          <EstadoCajaPanel
            turnoNombre={selectedTurno.nombre}
            cajaAbierta={selectedTurnoId === data.turnoActivoId && isCajaAbierta}
            esCajaCerrada={
              selectedTurnoId === data.turnoActivoId &&
              data.esCajaCerrada &&
              Boolean(data.cierrePdfResumen)
            }
            canEditSaldoInicial={canManageAdminActions}
            puedeEditarObservaciones={data.puedeEditarObservaciones}
            saldoInicial={data.saldoInicial}
            totalIngresos={data.totalIngresos}
            totalEgresos={data.totalEgresos}
            saldoActual={data.saldoActual}
            modoArqueoCiegoOculto={data.modoArqueoCiegoOculto}
            habitacionesStats={data.habitacionesStats}
            observaciones={observaciones}
            isSavingObservaciones={isSavingObs}
            isGeneratingPdf={isGeneratingPdf}
            observacionesFeedback={obsFeedback}
            onObservacionesChange={setObservaciones}
            onAbrirPdfCierre={handleAbrirPdfCierre}
            onDescargarPdfCierre={handleDescargarPdfCierre}
            onGuardarObservaciones={handleGuardarObservaciones}
            onEditarSaldoInicial={handleOpenEditSaldoModal}
            onVerDetalleIngresos={() => scrollToMovimientosWithFilter('INGRESO')}
            onVerDetalleEgresos={() => scrollToMovimientosWithFilter('EGRESO')}
          />
        </div>
      </div>

      {/* Create / Edit Manual Movement Modal */}
      <RegistrarMovimientoModal
        isOpen={modalMode !== 'NONE'}
        onClose={() => {
          setModalMode('NONE');
          setMovimientoToEdit(null);
        }}
        tipoDefault={modalMode === 'EGRESO' ? 'EGRESO' : 'INGRESO'}
        movimientoToEdit={modalMode === 'EDIT' ? movimientoToEdit : null}
        onConfirm={handleConfirmMovimiento}
        onConfirmEdit={handleConfirmEditMovimiento}
      />

      {/* Edit Saldo Inicial Modal (ADMIN only) */}
      <Dialog
        open={isEditSaldoOpen}
        onOpenChange={(open) => {
          if (!isSavingSaldo) setIsEditSaldoOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-sm rounded-2xl border border-border p-5 gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold">
                  Editar saldo inicial
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Ajuste auditado del fondo inicial del turno abierto.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSaveSaldoInicial} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor={saldoInputId} className="text-xs font-semibold text-foreground/90">
                Nuevo saldo inicial ($ ARS)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono pointer-events-none">
                  $
                </span>
                <Input
                  id={saldoInputId}
                  name="montoInicial"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  required
                  aria-invalid={Boolean(saldoError)}
                  aria-describedby={saldoError ? saldoErrorId : undefined}
                  value={saldoInicialInput}
                  onChange={(e) => setSaldoInicialInput(e.target.value)}
                  className="h-9 rounded-xl pl-8 pr-3 text-xs font-mono font-bold"
                />
              </div>
              {saldoError && (
                <p id={saldoErrorId} role="alert" className="text-[11px] text-red-600 dark:text-red-400">
                  {saldoError}
                </p>
              )}
            </div>

            <DialogFooter className="bg-transparent border-t-0 mx-0 mb-0 p-0 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isSavingSaldo}
                onClick={() => setIsEditSaldoOpen(false)}
                className="rounded-xl text-xs cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSavingSaldo}
                className="rounded-xl text-xs font-semibold cursor-pointer"
              >
                {isSavingSaldo ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <span>Guardar saldo</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Manual Movement Confirmation Dialog (ADMIN only) */}
      <Dialog
        open={Boolean(movimientoToDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setMovimientoToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-sm rounded-2xl border border-red-500/30 p-5 gap-4">
          <DialogHeader>
            <div className="flex items-center gap-2.5 text-red-700 dark:text-red-400">
              <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Eliminar movimiento
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Esta acción quedará registrada en auditoría.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {movimientoToDelete && (
            <div className="p-3.5 rounded-xl bg-muted/50 border border-border text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tipo:</span>
                <span className="font-semibold">
                  {movimientoToDelete.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Concepto:</span>
                <span className="font-semibold text-right">{movimientoToDelete.concepto}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Importe:</span>
                <span className="font-mono font-bold">
                  $ {movimientoToDelete.importe.toLocaleString('es-AR')}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="bg-transparent border-t-0 mx-0 mb-0 p-0 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setMovimientoToDelete(null)}
              className="rounded-xl text-xs cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDeleteMovimiento}
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Eliminando...</span>
                </>
              ) : (
                <span>Eliminar movimiento</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
