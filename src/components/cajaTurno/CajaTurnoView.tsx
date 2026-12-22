'use client';

import React, { useState } from 'react';
import { Receipt, ArrowRightLeft, BedDouble, CheckCircle2, Clock } from 'lucide-react';
import type {
  CajaPorTurnoData,
  MovimientoCajaItem,
  RegistrarMovimientoManualInput,
} from '@/types';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { CajaTurnoHeroHeader } from './CajaTurnoHeroHeader';
import { TurnoSelectorCards } from './TurnoSelectorCards';
import { MovimientosTable } from './MovimientosTable';
import { EstadoCajaPanel } from './EstadoCajaPanel';
import { CajaAnalyticsWidgets } from './CajaAnalyticsWidgets';
import { RegistrarMovimientoModal } from './RegistrarMovimientoModal';
import { registrarMovimientoManualAction } from '@/actions/cajaTurno';

interface CajaTurnoViewProps {
  initialData: CajaPorTurnoData;
}

function formatCheckInTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(parsed);
}

export function CajaTurnoView({ initialData }: CajaTurnoViewProps) {
  const [data, setData] = useState<CajaPorTurnoData>(initialData);
  const [selectedTurnoId, setSelectedTurnoId] = useState<string>(
    initialData.turnoActivoId
  );
  const [observaciones, setObservaciones] = useState(initialData.observaciones);

  const [modalMode, setModalMode] = useState<'NONE' | 'INGRESO' | 'EGRESO'>('NONE');

  const selectedTurno =
    data.turnos.find((t) => t.id === selectedTurnoId) || data.turnos[0];

  const isCajaAbierta = data.conciliacionTurno
    ? !data.conciliacionTurno.esTurnoCerrado
    : selectedTurno.estado === 'ABIERTO';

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

  const handleConfirmMovimiento = async (input: RegistrarMovimientoManualInput) => {
    await registrarMovimientoManualAction(input);

    const nowStr = new Date().toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const nuevoMovimiento: MovimientoCajaItem = {
      id: `mov-${Date.now()}`,
      horaStr: nowStr,
      tipo: input.tipo,
      concepto: input.concepto,
      habitacionNumero: input.habitacionNumero,
      medioPago: input.medioPago,
      importe: input.importe,
      usuarioNombre: data.responsableNombre,
    };

    setData((prev) => {
      const isIngreso = input.tipo === 'INGRESO';
      const newIngresos = isIngreso
        ? prev.totalIngresos + input.importe
        : prev.totalIngresos;
      const newEgresos = !isIngreso
        ? prev.totalEgresos + input.importe
        : prev.totalEgresos;
      const newSaldo = prev.saldoInicial + newIngresos - newEgresos;

      return {
        ...prev,
        totalIngresos: newIngresos,
        totalEgresos: newEgresos,
        saldoActual: newSaldo,
        movimientos: [nuevoMovimiento, ...prev.movimientos],
      };
    });
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Header with Navigation to History */}
      <CajaTurnoHeroHeader />

      {/* 3 Shifts Selector Cards matching Image 3 */}
      <TurnoSelectorCards
        turnos={data.turnos}
        selectedTurnoId={selectedTurnoId}
        onSelectTurno={(id) => setSelectedTurnoId(id)}
      />

      {/* Master 2-Columns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (8 cols): Movements Table & Analytics Widgets */}
        <div className="lg:col-span-8 space-y-5">
          <MovimientosTable
            movimientos={data.movimientos}
            aperturaHora={data.aperturaHora}
            responsableNombre={data.responsableNombre}
            observaciones={observaciones}
            turnoNombre={selectedTurno.nombre}
            cajaAbierta={isCajaAbierta}
            onOpenIngresoModal={() => setModalMode('INGRESO')}
            onOpenEgresoModal={() => setModalMode('EGRESO')}
          />

          <CajaAnalyticsWidgets
            resumenMediosPago={data.resumenMediosPago}
            resumenConceptos={data.resumenConceptos}
          />

          {comprobantesResumen && (
            <div className="rounded-2xl border border-[#1e293b] bg-[#0c142b] p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white tracking-tight">
                    Comprobantes emitidos (caja registradora externa)
                  </h4>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                    comprobantesResumen.porcentaje >= 80
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                  }`}
                >
                  {comprobantesResumen.porcentaje}% emitidos
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-[#0e2124] border border-[#163a3d]">
                  <div className="text-lg font-extrabold font-mono text-emerald-400">
                    {comprobantesResumen.emitidos}
                  </div>
                  <div className="text-[11px] font-medium text-emerald-300 mt-0.5">
                    Emitidos
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    comprobantesResumen.sinEmitir > 0
                      ? 'bg-[#261e12] border-[#493718]'
                      : 'bg-[#111a38] border-[#1e293b]'
                  }`}
                >
                  <div
                    className={`text-lg font-extrabold font-mono ${
                      comprobantesResumen.sinEmitir > 0
                        ? 'text-amber-400'
                        : 'text-zinc-300'
                    }`}
                  >
                    {comprobantesResumen.sinEmitir}
                  </div>
                  <div
                    className={`text-[11px] font-medium mt-0.5 ${
                      comprobantesResumen.sinEmitir > 0
                        ? 'text-amber-300'
                        : 'text-zinc-400'
                    }`}
                  >
                    Sin emitir
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#101c38] border border-[#1d3161]">
                  <div className="text-lg font-extrabold font-mono text-blue-400">
                    {comprobantesResumen.totalEstadias}
                  </div>
                  <div className="text-[11px] font-medium text-blue-300 mt-0.5">
                    Total estadías
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      comprobantesResumen.porcentaje >= 80
                        ? 'bg-emerald-500'
                        : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, comprobantesResumen.porcentaje))}%` }}
                  />
                </div>
                <p className="text-[11px] text-zinc-400">
                  Seguimiento informativo de comprobantes emitidos por caja registradora externa sobre las estadías finalizadas del turno.
                </p>
              </div>
            </div>
          )}

          {conciliacionTurno && (
            <div className="rounded-2xl border border-[#1e293b] bg-[#0c142b] p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-blue-400" />
                  <h4 className="text-sm font-bold text-white tracking-tight">
                    Conciliación del turno / Pase de posta
                  </h4>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    conciliacionTurno.esTurnoCerrado
                      ? 'bg-slate-800 text-zinc-300 border-slate-700'
                      : 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                  }`}
                >
                  {conciliacionTurno.esTurnoCerrado
                    ? 'Turno cerrado · Traspaso sellado'
                    : 'Turno en curso'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0e2124] border border-[#163a3d] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-[11px] font-semibold text-emerald-300">
                        Habitaciones cobradas
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Estadías finalizadas en este turno
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-extrabold font-mono text-emerald-400">
                    {conciliacionTurno.habitacionesCobradas}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#101c38] border border-[#1d3161] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <BedDouble className="w-4 h-4 text-blue-400 shrink-0" />
                    <div>
                      <div className="text-[11px] font-semibold text-blue-300">
                        {conciliacionTurno.esTurnoCerrado
                          ? 'Habitaciones traspasadas'
                          : 'Habitaciones ocupadas / a traspasar'}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400">
                        Saldo pendiente: $ {totalSaldoTraspasado.toLocaleString('es-AR')}
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-extrabold font-mono text-blue-400">
                    {conciliacionTurno.habitacionesEnCurso.length}
                  </div>
                </div>
              </div>

              {conciliacionTurno.habitacionesEnCurso.length === 0 ? (
                <div className="py-4 px-3 rounded-xl bg-[#111a38] border border-[#1e293b] text-center text-xs text-zinc-400">
                  No hay habitaciones ocupadas ni traspasadas en este turno.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-zinc-300">
                    <thead className="bg-[#111a38] text-zinc-400 font-semibold uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
                      <tr>
                        <th className="py-2.5 px-3">Habitación</th>
                        <th className="py-2.5 px-3">Categoría</th>
                        <th className="py-2.5 px-3">Ingreso</th>
                        <th className="py-2.5 px-3 text-right">Saldo pendiente</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b]">
                      {conciliacionTurno.habitacionesEnCurso.map((hab) => (
                        <tr
                          key={hab.estadia_id}
                          className="hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-3 font-mono font-bold text-white">
                            Hab. {hab.habitacion_numero}
                          </td>
                          <td className="py-2.5 px-3 text-zinc-300">
                            {hab.categoria}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-zinc-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-blue-400" />
                              {formatCheckInTime(hab.fecha_ingreso)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-right text-amber-300">
                            $ {Number(hab.saldo_pendiente || 0).toLocaleString('es-AR')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column (4 cols): Shift Cash Balance & Final Close CTA */}
        <div className="lg:col-span-4 sticky top-20">
          <EstadoCajaPanel
            turnoNombre={selectedTurno.nombre}
            cajaAbierta={isCajaAbierta}
            saldoInicial={data.saldoInicial}
            totalIngresos={data.totalIngresos}
            totalEgresos={data.totalEgresos}
            saldoActual={data.saldoActual}
            habitacionesStats={data.habitacionesStats}
            observaciones={observaciones}
            onObservacionesChange={setObservaciones}
            onPrintResumen={handlePrint}
            onGuardarObservaciones={() => {}}
          />
        </div>
      </div>

      {/* Manual Movement Modal */}
      <RegistrarMovimientoModal
        isOpen={modalMode !== 'NONE'}
        onClose={() => setModalMode('NONE')}
        tipoDefault={modalMode === 'EGRESO' ? 'EGRESO' : 'INGRESO'}
        onConfirm={handleConfirmMovimiento}
      />
    </div>
  );
}
