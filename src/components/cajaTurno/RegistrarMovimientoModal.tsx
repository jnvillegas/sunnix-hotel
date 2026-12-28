'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ArrowDownLeft, Check } from 'lucide-react';
import type { RegistrarMovimientoManualInput } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface RegistrarMovimientoModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipoDefault: 'INGRESO' | 'EGRESO';
  onConfirm: (input: RegistrarMovimientoManualInput) => Promise<void>;
}

export function RegistrarMovimientoModal({
  isOpen,
  onClose,
  tipoDefault,
  onConfirm,
}: RegistrarMovimientoModalProps) {
  const [tipo, setTipo] = useState<'INGRESO' | 'EGRESO'>(tipoDefault);
  const [concepto, setConcepto] = useState('');
  const [habitacionNumero, setHabitacionNumero] = useState('');
  const [medioPago, setMedioPago] =
    useState<RegistrarMovimientoManualInput['medioPago']>('Efectivo');
  const [importe, setImporte] = useState<number>(0);
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTipo(tipoDefault);
    }
  }, [isOpen, tipoDefault]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concepto.trim() || importe <= 0) return;

    setIsSubmitting(true);
    try {
      await onConfirm({
        tipo,
        concepto: concepto.trim(),
        habitacionNumero: habitacionNumero.trim() || undefined,
        medioPago,
        importe,
        observaciones: observaciones.trim() || undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0 rounded-2xl border border-border ring-0 bg-card text-card-foreground shadow-xl">
        {/* Header */}
        <DialogHeader className="p-5 pr-12 border-b border-border flex-row items-center gap-2.5 text-left">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              tipo === 'INGRESO'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                : 'bg-red-500/10 border-red-500/25 text-red-700 dark:text-red-400'
            }`}
          >
            {tipo === 'INGRESO' ? (
              <ArrowUpRight className="w-4 h-4" />
            ) : (
              <ArrowDownLeft className="w-4 h-4" />
            )}
          </div>
          <div className="space-y-0.5">
            <DialogTitle className="text-base font-bold text-card-foreground tracking-tight">
              Registrar {tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} de Caja
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Movimiento directo en el turno activo.
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Tipo Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={tipo === 'INGRESO' ? 'default' : 'outline'}
              onClick={() => setTipo('INGRESO')}
              className={`h-9 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer ${
                tipo === 'INGRESO'
                  ? 'bg-emerald-600 hover:bg-emerald-600/90 text-white border-emerald-600 shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Ingreso</span>
            </Button>
            <Button
              type="button"
              variant={tipo === 'EGRESO' ? 'default' : 'outline'}
              onClick={() => setTipo('EGRESO')}
              className={`h-9 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer ${
                tipo === 'EGRESO'
                  ? 'bg-red-600 hover:bg-red-600/90 text-white border-red-600 shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Egreso</span>
            </Button>
          </div>

          {/* Concepto */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground/90">
              Concepto / Motivo
            </label>
            <Input
              type="text"
              required
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder="Ej: Compra artículos limpieza, Consumo minibar..."
              className="h-9 rounded-xl px-3 text-xs md:text-xs"
            />
          </div>

          {/* Importe */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground/90">
              Importe ($ ARS)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                $
              </span>
              <Input
                type="number"
                required
                min={1}
                step={50}
                value={importe || ''}
                onChange={(e) => setImporte(Number(e.target.value))}
                placeholder="0"
                className="h-9 rounded-xl pl-8 pr-3 text-xs md:text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Medio de pago */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/90">
                Medio de pago
              </label>
              <select
                value={medioPago}
                onChange={(e) =>
                  setMedioPago(
                    e.target.value as RegistrarMovimientoManualInput['medioPago']
                  )
                }
                className="w-full h-9 bg-background dark:bg-input/30 border border-input rounded-xl px-3 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-3 focus:ring-ring/50 cursor-pointer"
              >
                <option value="Efectivo" className="bg-popover text-popover-foreground">
                  Efectivo
                </option>
                <option value="Tarjeta" className="bg-popover text-popover-foreground">
                  Tarjeta
                </option>
              </select>
            </div>

            {/* Habitación (opcional) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/90">
                Habitación (opcional)
              </label>
              <Input
                type="text"
                value={habitacionNumero}
                onChange={(e) => setHabitacionNumero(e.target.value)}
                placeholder="Ej: 12"
                className="h-9 rounded-xl px-3 text-xs md:text-xs font-mono"
              />
            </div>
          </div>

          {/* Observaciones */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground/90">
              Observaciones / Comprobante
            </label>
            <Input
              type="text"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Número de ticket o factura..."
              className="h-9 rounded-xl px-3 text-xs md:text-xs"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || importe <= 0 || !concepto.trim()}
              className={`h-9 gap-2 px-5 rounded-xl font-semibold text-xs shadow-sm cursor-pointer text-white ${
                tipo === 'INGRESO'
                  ? 'bg-emerald-600 hover:bg-emerald-600/90'
                  : 'bg-red-600 hover:bg-red-600/90'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Guardando...' : 'Confirmar movimiento'}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
