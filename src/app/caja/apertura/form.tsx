'use client';

import { useActionState } from 'react';
import { abrirCajaAction, type CajaActionResult } from '@/actions/caja';
import { DollarSign, FileText, LockOpen, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AperturaCajaForm() {
  const [state, formAction, isPending] = useActionState<CajaActionResult, FormData>(
    async (_prevState, formData) => {
      const result = await abrirCajaAction(formData);
      return result || {};
    },
    {}
  );

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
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
            step="0.01"
            min="0"
            required
            autoFocus
            placeholder="0.00"
            className="h-10 pl-9 text-base font-mono bg-background focus-visible:border-amber-500 focus-visible:ring-amber-500/30"
          />
        </div>
        <p className="text-[11px] text-muted-foreground mt-1 font-mono">
          Declare la suma exacta de billetes físicos recibidos del turno saliente.
        </p>
      </div>

      <div>
        <label
          htmlFor="observaciones"
          className="block text-xs font-medium uppercase tracking-wider text-foreground/80 mb-1.5 font-mono"
        >
          Novedades / Observaciones de Relevo (Opcional)
        </label>
        <div className="relative">
          <FileText className="w-4 h-4 absolute left-3 top-3 text-muted-foreground pointer-events-none" />
          <textarea
            id="observaciones"
            name="observaciones"
            rows={2}
            placeholder="Ej: Se reciben $15.000 en cambio chico y 2 llaves maestras..."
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
