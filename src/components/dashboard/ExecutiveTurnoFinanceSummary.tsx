'use client';

import React from 'react';
import Link from 'next/link';
import { Wallet, ArrowDownLeft, ArrowUpRight, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  getCurrentShift,
  type WorkShiftDefinition,
} from '@/lib/shifts/workShifts';

interface ExecutiveTurnoFinanceSummaryProps {
  activeShift?: WorkShiftDefinition;
}

export function ExecutiveTurnoFinanceSummary({
  activeShift,
}: ExecutiveTurnoFinanceSummaryProps = {}) {
  const currentShift = activeShift ?? getCurrentShift();
  const conceptos = [
    { label: 'Estadías y horas extra', percent: 72, monto: '$ 138.000', color: 'bg-blue-600 dark:bg-blue-500' },
    { label: 'Bar y Room Service', percent: 18, monto: '$ 34.500', color: 'bg-violet-600 dark:bg-violet-500' },
    { label: 'Otros ingresos y señas', percent: 10, monto: '$ 18.500', color: 'bg-emerald-600 dark:bg-emerald-500' },
  ];

  const mediosPago = [
    { label: 'Efectivo', percent: 58, monto: '$ 111.000', color: 'bg-emerald-600 dark:bg-emerald-500' },
    { label: 'Tarjeta', percent: 42, monto: '$ 80.500', color: 'bg-blue-600 dark:bg-blue-500' },
  ];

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
              <div className="text-xs font-semibold text-muted-foreground">Saldo inicial turno</div>
              <div className="text-xl font-bold font-mono text-foreground mt-1">$ 50.000</div>
            </div>
            <div>
              <Separator className="my-3.5" />
              <div className="flex items-center justify-between text-[11px] font-mono font-semibold">
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <ArrowDownLeft className="w-3.5 h-3.5" /> +$ 191.500
                </span>
                <span className="flex items-center gap-1 text-red-600 dark:text-rose-400">
                  <ArrowUpRight className="w-3.5 h-3.5" /> -$ 17.000
                </span>
              </div>
            </div>
          </div>

          {/* Facturación por Concepto */}
          <div className="p-4 rounded-xl bg-muted/40 dark:bg-background/60 border border-border space-y-2.5">
            <div className="text-xs font-semibold text-foreground">Ingresos por concepto</div>
            <div className="space-y-2">
              {conceptos.map((c, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">{c.label}</span>
                    <span className="font-mono text-foreground font-bold">{c.monto}</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${c.color} rounded-full`}
                      style={{ width: `${c.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Medios de Pago */}
          <div className="p-4 rounded-xl bg-muted/40 dark:bg-background/60 border border-border space-y-2.5">
            <div className="text-xs font-semibold text-foreground">Medios de recaudación</div>
            <div className="space-y-2">
              {mediosPago.map((m, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">{m.label}</span>
                    <span className="font-mono text-foreground font-bold">{m.monto}</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${m.color} rounded-full`}
                      style={{ width: `${m.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
