'use client';

import React, { useEffect, useId, useState } from 'react';
import { ArrowUpRight, ArrowDownLeft, Check, CircleAlert, Pencil } from 'lucide-react';
import type {
  EditarMovimientoManualInput,
  MovimientoCajaItem,
  RegistrarMovimientoManualInput,
} from '@/types';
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
  movimientoToEdit?: MovimientoCajaItem | null;
  onConfirm: (input: RegistrarMovimientoManualInput) => Promise<void>;
  onConfirmEdit?: (input: EditarMovimientoManualInput) => Promise<void>;
}

export function RegistrarMovimientoModal({
  isOpen,
  onClose,
  tipoDefault,
  movimientoToEdit = null,
  onConfirm,
  onConfirmEdit,
}: RegistrarMovimientoModalProps) {
  const isEditMode = Boolean(movimientoToEdit);
  const baseId = useId();
  const conceptoId = `${baseId}-concepto`;
  const conceptoErrId = `${baseId}-concepto-error`;
  const importeId = `${baseId}-importe`;
  const importeErrId = `${baseId}-importe-error`;
  const medioPagoId = `${baseId}-medio-pago`;
  const habitacionId = `${baseId}-habitacion`;
  const observacionesId = `${baseId}-observaciones`;

  const [tipo, setTipo] = useState<'INGRESO' | 'EGRESO'>(tipoDefault);
  const [concepto, setConcepto] = useState('');
  const [habitacionNumero, setHabitacionNumero] = useState('');
  const [medioPago, setMedioPago] =
    useState<RegistrarMovimientoManualInput['medioPago']>('Efectivo');
  const [importeStr, setImporteStr] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setSubmitted(false);
    setFormError(null);

    if (movimientoToEdit) {
      setTipo(movimientoToEdit.tipo);
      setConcepto(movimientoToEdit.concepto);
      setHabitacionNumero(movimientoToEdit.habitacionNumero ?? '');
      setMedioPago(movimientoToEdit.medioPago);
      setImporteStr(String(movimientoToEdit.importe));
      setObservaciones(movimientoToEdit.observaciones ?? '');
    } else {
      setTipo(tipoDefault);
      setConcepto('');
      setHabitacionNumero('');
      setMedioPago('Efectivo');
      setImporteStr('');
      setObservaciones('');
    }
  }, [isOpen, tipoDefault, movimientoToEdit]);

  const parsedImporte = Number(importeStr.replace(',', '.'));
  const conceptoError =
    submitted && concepto.trim().length < 2
      ? 'Ingrese un concepto de al menos 2 caracteres.'
      : null;
  const importeError =
    submitted && (!Number.isFinite(parsedImporte) || parsedImporte <= 0)
      ? 'Ingrese un importe válido mayor a 0.'
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    if (concepto.trim().length < 2 || !Number.isFinite(parsedImporte) || parsedImporte <= 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode && movimientoToEdit && onConfirmEdit) {
        await onConfirmEdit({
          movimientoId: movimientoToEdit.id,
          tipo,
          concepto: concepto.trim(),
          habitacionNumero: habitacionNumero.trim() || undefined,
          medioPago,
          importe: parsedImporte,
          observaciones: observaciones.trim() || undefined,
        });
      } else {
        await onConfirm({
          tipo,
          concepto: concepto.trim(),
          habitacionNumero: habitacionNumero.trim() || undefined,
          medioPago,
          importe: parsedImporte,
          observaciones: observaciones.trim() || undefined,
        });
      }
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el movimiento. Intente nuevamente.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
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
            {isEditMode ? (
              <Pencil className="w-4 h-4" />
            ) : tipo === 'INGRESO' ? (
              <ArrowUpRight className="w-4 h-4" />
            ) : (
              <ArrowDownLeft className="w-4 h-4" />
            )}
          </div>
          <div className="space-y-0.5">
            <DialogTitle className="text-base font-bold text-card-foreground tracking-tight">
              {isEditMode
                ? `Editar ${tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} de Caja`
                : `Registrar ${tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'} de Caja`}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {isEditMode
                ? 'Modificación auditada del movimiento manual en el turno activo.'
                : 'Movimiento directo en el turno activo.'}
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs flex items-center gap-2"
            >
              <CircleAlert className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Tipo Toggle */}
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de movimiento">
            <Button
              type="button"
              variant={tipo === 'INGRESO' ? 'default' : 'outline'}
              aria-pressed={tipo === 'INGRESO'}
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
              aria-pressed={tipo === 'EGRESO'}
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
            <label htmlFor={conceptoId} className="text-xs font-semibold text-foreground/90">
              Concepto / Motivo
            </label>
            <Input
              id={conceptoId}
              name="concepto"
              type="text"
              required
              aria-invalid={Boolean(conceptoError)}
              aria-describedby={conceptoError ? conceptoErrId : undefined}
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder="Ej: Compra artículos limpieza, Caja chica..."
              className="h-9 rounded-xl px-3 text-xs md:text-xs"
            />
            {conceptoError && (
              <p id={conceptoErrId} role="alert" className="text-[11px] text-red-600 dark:text-red-400">
                {conceptoError}
              </p>
            )}
          </div>

          {/* Importe */}
          <div className="space-y-1.5">
            <label htmlFor={importeId} className="text-xs font-semibold text-foreground/90">
              Importe ($ ARS)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono pointer-events-none">
                $
              </span>
              <Input
                id={importeId}
                name="importe"
                type="number"
                required
                min="0.01"
                step="any"
                inputMode="decimal"
                aria-invalid={Boolean(importeError)}
                aria-describedby={importeError ? importeErrId : undefined}
                value={importeStr}
                onChange={(e) => setImporteStr(e.target.value)}
                placeholder="0.00"
                className="h-9 rounded-xl pl-8 pr-3 text-xs md:text-xs font-mono font-bold"
              />
            </div>
            {importeError && (
              <p id={importeErrId} role="alert" className="text-[11px] text-red-600 dark:text-red-400">
                {importeError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Medio de pago */}
            <div className="space-y-1.5">
              <label htmlFor={medioPagoId} className="text-xs font-semibold text-foreground/90">
                Medio de pago
              </label>
              <select
                id={medioPagoId}
                name="medioPago"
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
              <label htmlFor={habitacionId} className="text-xs font-semibold text-foreground/90">
                Habitación (opcional)
              </label>
              <Input
                id={habitacionId}
                name="habitacionNumero"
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
            <label htmlFor={observacionesId} className="text-xs font-semibold text-foreground/90">
              Observaciones / Comprobante
            </label>
            <Input
              id={observacionesId}
              name="observaciones"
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
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className={`h-9 gap-2 px-5 rounded-xl font-semibold text-xs shadow-sm cursor-pointer text-white ${
                tipo === 'INGRESO'
                  ? 'bg-emerald-600 hover:bg-emerald-600/90'
                  : 'bg-red-600 hover:bg-red-600/90'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? 'Guardando...'
                  : isEditMode
                    ? 'Guardar cambios'
                    : 'Confirmar movimiento'}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
