'use client';

import React, { useState } from 'react';
import {
  Wallet,
  ArrowUp,
  ArrowDown,
  Coins,
  BedDouble,
  Printer,
  Save,
  CheckCircle,
} from 'lucide-react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface EstadoCajaPanelProps {
  turnoNombre: string;
  cajaAbierta?: boolean;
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
  onObservacionesChange: (val: string) => void;
  onPrintResumen: () => void;
  onGuardarObservaciones: () => void;
}

export function EstadoCajaPanel({
  turnoNombre,
  cajaAbierta = true,
  saldoInicial,
  totalIngresos,
  totalEgresos,
  saldoActual,
  modoArqueoCiegoOculto = false,
  habitacionesStats,
  observaciones,
  onObservacionesChange,
  onPrintResumen,
  onGuardarObservaciones,
}: EstadoCajaPanelProps) {
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    onGuardarObservaciones();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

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
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="text-[11px] font-medium"
          >
            Editar
          </Button>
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
            className="border-emerald-500/30 bg-transparent text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 hover:text-emerald-800 dark:hover:text-emerald-300 text-[11px] font-medium"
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
            className="border-red-500/30 bg-transparent text-red-700 dark:text-red-400 hover:bg-red-500/15 hover:text-red-800 dark:hover:text-red-300 text-[11px] font-medium"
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
              Ingresos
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
              Salidas
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Observaciones del Cierre */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-card-foreground">
          Observaciones del cierre
        </label>
        <textarea
          value={observaciones}
          onChange={(e) => onObservacionesChange(e.target.value)}
          rows={3}
          placeholder="Agregá observaciones..."
          className="w-full bg-background dark:bg-input/30 border border-input rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-3 focus:ring-ring/50 transition-colors resize-none"
        />
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5 pt-1">
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onPrintResumen}
            className="w-full h-10 rounded-xl gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir resumen</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleSave}
            className="w-full h-10 rounded-xl gap-1.5 border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaved ? '¡Guardado!' : 'Guardar'}</span>
          </Button>
        </div>

        {/* Primary Closing Button */}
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
      </div>
    </Card>
  );
}
