import React from 'react';
import Link from 'next/link';
import { Wallet, ArrowDownLeft, ArrowUpRight, ArrowRight, EyeOff } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { CajaPorTurnoData } from '@/types';
import {
  getCurrentShift,
  type WorkShiftDefinition,
} from '@/lib/shifts/workShifts';

interface ExecutiveTurnoFinanceSummaryProps {
  activeShift?: WorkShiftDefinition;
  cajaData: CajaPorTurnoData;
}

function formatCurrency(amount: number): string {
  return `$ ${amount.toLocaleString('es-AR')}`;
}

function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function ExecutiveTurnoFinanceSummary({
  activeShift,
  cajaData,
}: ExecutiveTurnoFinanceSummaryProps) {
  const currentShift = activeShift ?? getCurrentShift();
  const isBlindHidden = Boolean(cajaData.modoArqueoCiegoOculto);

  const hasConceptosIngresos = cajaData.resumenConceptos.some((c) => c.monto > 0);
  const hasMediosPagoIngresos = cajaData.resumenMediosPago.some((m) => m.monto > 0);

  return (
    <Card className="rounded-2xl border border-border ring-0 py-0 shadow-sm">
      <CardHeader className="px-5 pt-5 pb-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <CardTitle className="text-sm font-bold text-card-foreground tracking-tight">
            Resumen financiero del turno actual
          </CardTitle>
          <Badge
            variant="outline"
            className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
          >
            Turno {currentShift.nombre}
          </Badge>
          {!cajaData.esCajaAbierta && (
            <Badge
              variant="outline"
              className="text-[10px] font-mono bg-muted text-muted-foreground border-border"
            >
              Caja cerrada
            </Badge>
          )}
        </div>

        <CardAction className="self-start sm:self-center">
          <Link
            href="/dashboard/caja"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            <span>Ir a Caja por Turno</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Metric Boxes */}
          <div className="p-4 rounded-xl bg-muted/40 dark:bg-background/60 border border-border flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold text-muted-foreground">
                Saldo inicial turno
              </div>
              <div className="text-xl font-bold font-mono text-foreground mt-1">
                {isBlindHidden
                  ? 'Oculto (Arqueo Ciego)'
                  : formatCurrency(cajaData.saldoInicial)}
              </div>
            </div>
            <div>
              <Separator className="my-3.5" />
              {isBlindHidden ? (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Ingresos y egresos ocultos hasta cierre</span>
                </div>
              ) : (
                <div className="flex items-center justify-between text-[11px] font-mono font-semibold">
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <ArrowDownLeft className="w-3.5 h-3.5" /> +
                    {formatCurrency(cajaData.totalIngresos)}
                  </span>
                  <span className="flex items-center gap-1 text-red-600 dark:text-rose-400">
                    <ArrowUpRight className="w-3.5 h-3.5" /> -
                    {formatCurrency(cajaData.totalEgresos)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Facturación por Concepto */}
          <div className="p-4 rounded-xl bg-muted/40 dark:bg-background/60 border border-border space-y-2.5">
            <div className="text-xs font-semibold text-foreground">
              Ingresos por concepto
            </div>
            {isBlindHidden ? (
              <div className="flex items-center gap-2 py-4 text-[11px] text-muted-foreground">
                <EyeOff className="w-4 h-4 shrink-0" />
                <span>Desglose oculto por modo Arqueo Ciego.</span>
              </div>
            ) : !hasConceptosIngresos ? (
              <div className="py-4 text-[11px] text-muted-foreground">
                Sin ingresos registrados en este turno.
              </div>
            ) : (
              <div className="space-y-2">
                {cajaData.resumenConceptos.map((c) => {
                  const widthPct = clampPercentage(c.porcentaje);
                  return (
                    <div key={c.concepto} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">{c.concepto}</span>
                        <span className="font-mono text-foreground font-bold">
                          {formatCurrency(c.monto)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: c.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Medios de Pago */}
          <div className="p-4 rounded-xl bg-muted/40 dark:bg-background/60 border border-border space-y-2.5">
            <div className="text-xs font-semibold text-foreground">
              Medios de recaudación
            </div>
            {isBlindHidden ? (
              <div className="flex items-center gap-2 py-4 text-[11px] text-muted-foreground">
                <EyeOff className="w-4 h-4 shrink-0" />
                <span>Totales por medio de pago ocultos por modo Arqueo Ciego.</span>
              </div>
            ) : !hasMediosPagoIngresos ? (
              <div className="py-4 text-[11px] text-muted-foreground">
                Sin recaudación registrada en este turno.
              </div>
            ) : (
              <div className="space-y-2">
                {cajaData.resumenMediosPago.map((m) => {
                  const widthPct = clampPercentage(m.porcentaje);
                  return (
                    <div key={m.medio} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">{m.medio}</span>
                        <span className="font-mono text-foreground font-bold">
                          {formatCurrency(m.monto)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: m.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
