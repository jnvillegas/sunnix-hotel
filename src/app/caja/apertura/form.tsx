'use client';

import { useActionState, useState } from 'react';
import { abrirCajaAction, type CajaActionResult } from '@/actions/caja';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import {
  AlertTriangle,
  DollarSign,
  FileText,
  Info,
  LockOpen,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AperturaCajaFormProps {
  saldoEsperado?: number | null;
  cajeroSaliente?: string | null;
  fechaCierreAnterior?: string | null;
}

export function AperturaCajaForm({
  saldoEsperado = null,
  cajeroSaliente = null,
  fechaCierreAnterior = null,
}: AperturaCajaFormProps) {
  const hasSaldoEsperado = saldoEsperado !== null && saldoEsperado !== undefined;
  const [montoInicialStr, setMontoInicialStr] = useState<string>(
    hasSaldoEsperado ? String(saldoEsperado) : ''
  );

  const [state, formAction, isPending] = useActionState<CajaActionResult, FormData>(
    async (_prevState, formData) => {
      const result = await abrirCajaAction(formData);
      return result || {};
    },
    {}
  );

  const parsedMonto = Number(montoInicialStr.replace(',', '.'));
  const hayDiscrepancia =
    hasSaldoEsperado &&
    montoInicialStr.trim() !== '' &&
    Number.isFinite(parsedMonto) &&
    Math.abs(parsedMonto - saldoEsperado) > 0.009;

  const diferencia = hayDiscrepancia ? parsedMonto - saldoEsperado : 0;

  const fechaCierreFormateada = fechaCierreAnterior
    ? new Date(fechaCierreAnterior).toLocaleString('es-AR', {
        timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : null;

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {hasSaldoEsperado && (
        <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-700 dark:text-blue-400 text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              {saldoEsperado > 0
                ? `El turno anterior dejó $ ${saldoEsperado.toLocaleString('es-AR')} en caja.`
                : 'El turno anterior dejó la caja en $0.'}
            </p>
            <p className="text-[11px] opacity-85 font-mono">
              Turno saliente: {cajeroSaliente || 'Operador anterior'}
              {fechaCierreFormateada ? ` · Cierre ${fechaCierreFormateada} hs` : ''}. Verifique el
              efectivo físico antes de confirmar.
            </p>
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="monto_inicial"
          className="block text-xs font-medium uppercase tracking-wider text-foreground/80 mb-1.5 font-mono"
        >
          Fondo Inicial en Efectivo ($ ARS) *
        </label>
        <div className="relative">
          <DollarSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            id="monto_inicial"
            name="monto_inicial"
            type="number"
            step="any"
            min="0"
            inputMode="decimal"
            required
            autoFocus
            value={montoInicialStr}
            onChange={(e) => setMontoInicialStr(e.target.value)}
            placeholder="0.00"
            className="h-10 pl-9 text-base font-mono bg-background focus-visible:border-amber-500 focus-visible:ring-amber-500/30"
          />
        </div>
        <p className="text-[11px] text-muted-foreground mt-1 font-mono">
          Declare la suma exacta de billetes físicos recibidos del turno saliente.
        </p>
      </div>

      {hayDiscrepancia && (
        <div
          role="status"
          className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Diferencia detectada respecto al turno anterior ({diferencia > 0 ? '+' : ''}
              $ {diferencia.toLocaleString('es-AR')}).
            </p>
            <p className="text-[11px] opacity-90">
              Para continuar, debe detallar el motivo en las observaciones de relevo. El evento quedará registrado en auditoría.
            </p>
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="observaciones"
          className="block text-xs font-medium uppercase tracking-wider text-foreground/80 mb-1.5 font-mono"
        >
          {hayDiscrepancia
            ? 'Motivo de diferencia / Observaciones de Relevo *'
            : 'Novedades / Observaciones de Relevo (Opcional)'}
        </label>
        <div className="relative">
          <FileText className="w-4 h-4 absolute left-3 top-3 text-muted-foreground pointer-events-none" />
          <textarea
            id="observaciones"
            name="observaciones"
            rows={2}
            required={hayDiscrepancia}
            aria-invalid={hayDiscrepancia && Boolean(state?.error)}
            placeholder={
              hayDiscrepancia
                ? 'Explique por qué el efectivo recibido difiere del saldo informado por el turno anterior...'
                : 'Ej: Se reciben $15.000 en cambio chico y 2 llaves maestras...'
            }
            className="w-full bg-background border border-input rounded-lg pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 transition-colors resize-none"
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="w-full h-10 bg-amber-500 hover:bg-amber-600 dark:hover:bg-amber-400 text-white dark:text-neutral-950 font-bold text-sm tracking-wide cursor-pointer shadow-lg shadow-amber-500/10"
      >
        {isPending ? (
          <>
            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Inicializando sesión de caja...</span>
          </>
        ) : (
          <>
            <LockOpen className="w-4 h-4" />
            <span>Habilitar Turno y Desbloquear Rack</span>
          </>
        )}
      </Button>
    </form>
  );
}
