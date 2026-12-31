'use client';

import React from 'react';
import {
  Wallet,
  ArrowUp,
  ArrowDown,
  Coins,
  BedDouble,
  FileText,
  Download,
  Save,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface EstadoCajaPanelProps {
  turnoNombre: string;
  cajaAbierta?: boolean;
  esCajaCerrada?: boolean;
  canEditSaldoInicial?: boolean;
  puedeEditarObservaciones?: boolean;
  saldoInicial: number;
  totalIngresos: number;
  totalEgresos: number;
  saldoActual: number;
  modoArqueoCiegoOculto?: boolean;
  habitacionesStats: {
    ingresos: number;
    extensiones: number;
    salidas: number;
  };
  observaciones: string;
  isSavingObservaciones?: boolean;
  isGeneratingPdf?: boolean;
  observacionesFeedback?: { type: 'success' | 'error'; text: string } | null;
  onObservacionesChange: (val: string) => void;
  onAbrirPdfCierre?: () => void;
  onDescargarPdfCierre?: () => void;
  onGuardarObservaciones: () => void;
  onEditarSaldoInicial?: () => void;
  onVerDetalleIngresos?: () => void;
  onVerDetalleEgresos?: () => void;
}

export function EstadoCajaPanel({
  turnoNombre,
  cajaAbierta = true,
  esCajaCerrada = false,
  canEditSaldoInicial = false,
  puedeEditarObservaciones = true,
  saldoInicial,
  totalIngresos,
  totalEgresos,
  saldoActual,
  modoArqueoCiegoOculto = false,
  habitacionesStats,
  observaciones,
  isSavingObservaciones = false,
  isGeneratingPdf = false,
  observacionesFeedback = null,
  onObservacionesChange,
  onAbrirPdfCierre,
  onDescargarPdfCierre,
  onGuardarObservaciones,
  onEditarSaldoInicial,
  onVerDetalleIngresos,
  onVerDetalleEgresos,
}: EstadoCajaPanelProps) {
  return (
    <Card className="rounded-2xl border border-border ring-0 bg-card p-5 shadow-sm gap-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <h3 className="text-sm font-bold text-card-foreground tracking-tight">
          Estado de caja – {turnoNombre}
        </h3>
        <Badge
          variant="outline"
          className={`text-[10px] font-bold ${
            cajaAbierta
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
              : 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25'
          }`}
        >
          {cajaAbierta ? '↑ Abierta' : 'Cerrada'}
        </Badge>
      </div>

      {/* 4 Financial Balances Cards */}
      <div className="space-y-2.5">
        {/* 1. Saldo Inicial */}
        <div className="p-3 rounded-xl bg-muted/50 border border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Coins className="w-4 h-4 text-muted-foreground" />
            <div>
              <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                Saldo inicial
              </div>
              <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                {modoArqueoCiegoOculto
                  ? 'Oculto (Arqueo Ciego)'
                  : `$ ${saldoInicial.toLocaleString('es-AR')}`}
              </div>
            </div>
          </div>
          {canEditSaldoInicial && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onEditarSaldoInicial}
              className="text-[11px] font-medium cursor-pointer"
            >
              Editar
            </Button>
          )}
        </div>

        {/* 2. Total Ingresos */}
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ArrowUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="text-[10px] uppercase font-semibold text-emerald-700 dark:text-emerald-400">
                Total ingresos
              </div>
              <div className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                {modoArqueoCiegoOculto
                  ? 'Oculto (Arqueo Ciego)'
                  : `↑ $ ${totalIngresos.toLocaleString('es-AR')}`}
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onVerDetalleIngresos}
            className="border-emerald-500/30 bg-transparent text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 hover:text-emerald-800 dark:hover:text-emerald-300 text-[11px] font-medium cursor-pointer"
          >
            Ver detalle
          </Button>
        </div>

        {/* 3. Total Egresos */}
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ArrowDown className="w-4 h-4 text-red-600 dark:text-red-400" />
            <div>
              <div className="text-[10px] uppercase font-semibold text-red-700 dark:text-red-400">
                Total egresos
              </div>
              <div className="text-sm font-bold font-mono text-red-700 dark:text-red-400 mt-0.5">
                {modoArqueoCiegoOculto
                  ? 'Oculto (Arqueo Ciego)'
                  : `↓ $ ${totalEgresos.toLocaleString('es-AR')}`}
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onVerDetalleEgresos}
            className="border-red-500/30 bg-transparent text-red-700 dark:text-red-400 hover:bg-red-500/15 hover:text-red-800 dark:hover:text-red-300 text-[11px] font-medium cursor-pointer"
          >
            Ver detalle
          </Button>
        </div>

        {/* 4. Saldo Actual (Highlighted) */}
        <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/30 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-semibold text-primary">
              Saldo actual
            </div>
            <div className="text-lg font-extrabold font-mono text-foreground mt-0.5">
              {modoArqueoCiegoOculto
                ? 'Oculto (Arqueo Ciego)'
                : `$ ${saldoActual.toLocaleString('es-AR')}`}
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Habitaciones del Turno */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-card-foreground">
          <BedDouble className="w-3.5 h-3.5 text-primary" />
          <span>Habitaciones del turno</span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
            <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
              {habitacionesStats.ingresos}
            </div>
            <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
              Check-ins
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/25">
            <div className="text-base font-extrabold text-blue-700 dark:text-blue-400">
              {habitacionesStats.extensiones}
            </div>
            <div className="text-[10px] font-medium text-blue-700 dark:text-blue-400 mt-0.5">
              Extensiones
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/25">
            <div className="text-base font-extrabold text-red-700 dark:text-red-400">
              {habitacionesStats.salidas}
            </div>
            <div className="text-[10px] font-medium text-red-700 dark:text-red-400 mt-0.5">
              Check-outs
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Observaciones del Cierre */}
      <div className="space-y-1.5">
        <label
          htmlFor="observaciones-cierre-caja"
          className="text-xs font-bold text-card-foreground"
        >
          Observaciones del cierre
        </label>
        <textarea
          id="observaciones-cierre-caja"
          name="observaciones"
          value={observaciones}
          onChange={(e) => onObservacionesChange(e.target.value)}
          disabled={!puedeEditarObservaciones}
          rows={3}
          placeholder="Agregue observaciones del turno..."
          className="w-full bg-background dark:bg-input/30 border border-input rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-3 focus:ring-ring/50 transition-colors resize-none disabled:opacity-60"
        />
        {observacionesFeedback && (
          <p
            role="status"
            className={`text-[11px] font-medium ${
              observacionesFeedback.type === 'success'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {observacionesFeedback.text}
          </p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5 pt-1">
        {esCajaCerrada ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="default"
              disabled={isGeneratingPdf || !onAbrirPdfCierre}
              onClick={onAbrirPdfCierre}
              className="flex-1 h-10 rounded-xl gap-2 text-xs font-semibold cursor-pointer"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>{isGeneratingPdf ? 'Generando PDF...' : 'Abrir PDF de cierre'}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={isGeneratingPdf || !onDescargarPdfCierre}
              onClick={onDescargarPdfCierre}
              aria-label="Descargar PDF"
              title="Descargar PDF"
              className="h-10 w-10 rounded-xl shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <>
            {puedeEditarObservaciones && (
              <Button
                type="button"
                variant="outline"
                disabled={isSavingObservaciones}
                onClick={onGuardarObservaciones}
                className="w-full h-10 rounded-xl gap-1.5 border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary text-xs font-semibold cursor-pointer"
              >
                {isSavingObservaciones ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>
                  {isSavingObservaciones ? 'Guardando...' : 'Guardar observaciones'}
                </span>
              </Button>
            )}

            {/* Primary Closing Button */}
            {cajaAbierta && (
              <Link
                href="/caja/cierre"
                className={buttonVariants({
                  variant: 'default',
                  size: 'lg',
                  className:
                    'w-full h-11 rounded-xl gap-2 font-semibold text-xs sm:text-sm shadow-sm cursor-pointer',
                })}
              >
                <CheckCircle className="w-4 h-4" />
                <span>Finalizar y cerrar turno</span>
              </Link>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
