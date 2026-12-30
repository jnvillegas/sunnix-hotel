'use client';

import React, { useState, useTransition } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { registrarMovimientoExtraordinarioAction } from '@/actions/ingresosEgresos';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import type { MovimientoFinancieroItem } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface RegistrarMovimientoFinancieroModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (nuevo: MovimientoFinancieroItem) => void;
}

export function RegistrarMovimientoFinancieroModal({
  isOpen,
  onClose,
  onSuccess,
}: RegistrarMovimientoFinancieroModalProps) {
  const [isPending, startTransition] = useTransition();
  const [tipo, setTipo] = useState<'INGRESO' | 'EGRESO'>('EGRESO');
  const [categoria, setCategoria] = useState<string>('INSUMOS');
  const [concepto, setConcepto] = useState<string>('');
  const [monto, setMonto] = useState<string>('');
  const [medioPago, setMedioPago] = useState<'Efectivo' | 'Tarjeta'>('Efectivo');
  const [comprobanteNumero, setComprobanteNumero] = useState<string>('');
  const [habitacionNumero, setHabitacionNumero] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedMonto = parseFloat(monto);
    if (!concepto.trim()) {
      setErrorMsg('Por favor especifique el concepto del movimiento.');
      return;
    }
    if (isNaN(parsedMonto) || parsedMonto <= 0) {
      setErrorMsg('Ingrese un monto válido mayor a $ 0.');
      return;
    }

    startTransition(async () => {
      const res = await registrarMovimientoExtraordinarioAction({
        tipo,
        categoria,
        concepto: concepto.trim(),
        monto: parsedMonto,
        medioPago,
        comprobanteNumero: comprobanteNumero.trim() || undefined,
        habitacionNumero: habitacionNumero.trim() || undefined,
      });

      if (res.success) {
        const now = new Date();
        const fechaStr = now.toLocaleDateString('es-AR', {
          timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
        const horaStr = now.toLocaleTimeString('es-AR', {
          timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        });

        const getCatNombre = (cat: string) => {
          switch (cat) {
            case 'ESTADIAS': return 'Estadías';
            case 'BAR_ROOM_SERVICE': return 'Bar & Room Service';
            case 'INSUMOS': return 'Insumos & Limpieza';
            case 'MANTENIMIENTO': return 'Mantenimiento & Obras';
            case 'SERVICIOS': return 'Servicios';
            case 'RETIRO_CAJA': return 'Retiro de Tesorería';
            default: return 'Otros';
          }
        };

        const nuevoItem: MovimientoFinancieroItem = {
          id: `mov-${Date.now()}`,
          fechaStr,
          horaStr,
          tipo,
          categoria: categoria as MovimientoFinancieroItem['categoria'],
          categoriaNombre: getCatNombre(categoria),
          concepto: concepto.trim(),
          habitacionNumero: habitacionNumero.trim() || undefined,
          medioPago,
          comprobanteNumero: comprobanteNumero.trim() || 'REC-MANUAL',
          monto: parsedMonto,
          usuarioNombre: 'Operador',
        };

        setConcepto('');
        setMonto('');
        setComprobanteNumero('');
        setHabitacionNumero('');
        onSuccess(nuevoItem);
        onClose();
      } else {
        setErrorMsg(res.error || 'Ocurrió un error al guardar.');
      }
    });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto p-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground ring-0 shadow-2xl">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-border bg-muted/40">
          <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
            Registrar movimiento de tesorería
          </DialogTitle>
        </DialogHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tipo Selector */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Tipo de movimiento
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setTipo('INGRESO');
                    setCategoria('ESTADIAS');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                    tipo === 'INGRESO'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/35 shadow-xs'
                      : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>INGRESO (+)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTipo('EGRESO');
                    setCategoria('INSUMOS');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                    tipo === 'EGRESO'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/35 shadow-xs'
                      : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>EGRESO (-)</span>
                </button>
              </div>
            </div>

            {/* Categoría & Medio de Pago */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Categoría
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full h-9 bg-background border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring transition-colors"
                >
                  {tipo === 'INGRESO' ? (
                    <>
                      <option value="ESTADIAS">Estadías</option>
                      <option value="BAR_ROOM_SERVICE">Bar & Room Service</option>
                      <option value="OTROS">Otros Ingresos / Anticipos</option>
                    </>
                  ) : (
                    <>
                      <option value="INSUMOS">Insumos & Limpieza</option>
                      <option value="MANTENIMIENTO">Mantenimiento & Obras</option>
                      <option value="SERVICIOS">Servicios Públicos / Impuestos</option>
                      <option value="RETIRO_CAJA">Retiro de Tesorería</option>
                      <option value="OTROS">Otros Egresos</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Medio de pago
                </label>
                <select
                  value={medioPago}
                  onChange={(e) => setMedioPago(e.target.value as 'Efectivo' | 'Tarjeta')}
                  className="w-full h-9 bg-background border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring transition-colors"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Tarjeta">Tarjeta</option>
                </select>
              </div>
            </div>

            {/* Concepto */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Concepto / Detalle
              </label>
              <Input
                type="text"
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                placeholder="Ej: Pago de reparaciones de plomería habitación 22"
                className="h-9 rounded-xl px-3 text-xs md:text-xs bg-background dark:bg-input/30"
              />
            </div>

            {/* Monto & Comprobante */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Monto ($ ARS)
                </label>
                <Input
                  type="number"
                  min="1"
                  step="any"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  placeholder="0"
                  className="h-9 rounded-xl px-3 text-xs md:text-xs font-mono font-bold bg-background dark:bg-input/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  N° de Comprobante / Recibo{' '}
                  <span className="text-muted-foreground font-normal">(opcional)</span>
                </label>
                <Input
                  type="text"
                  value={comprobanteNumero}
                  onChange={(e) => setComprobanteNumero(e.target.value)}
                  placeholder="Ej: FACT-A-9921"
                  className="h-9 rounded-xl px-3 text-xs md:text-xs font-mono bg-background dark:bg-input/30"
                />
              </div>
            </div>

            {/* Habitación Vinculada */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Habitación / Suite vinculada{' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </label>
              <Input
                type="text"
                value={habitacionNumero}
                onChange={(e) => setHabitacionNumero(e.target.value)}
                placeholder="Ej: 12, 22 o dejar vacío si es gasto general"
                className="h-9 rounded-xl px-3 text-xs md:text-xs bg-background dark:bg-input/30"
              />
            </div>
          </div>

          {/* Actions */}
          <DialogFooter className="mx-0 mb-0 px-6 py-4 border-t border-border bg-muted/40 rounded-b-2xl">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isPending}
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className={`rounded-xl px-5 text-xs font-bold text-white shadow-sm cursor-pointer ${
                tipo === 'INGRESO'
                  ? 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                  : 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500'
              }`}
            >
              {isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirmar {tipo.toLowerCase()}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
