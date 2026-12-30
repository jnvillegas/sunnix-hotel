'use client';

import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Scale, TrendingUp } from 'lucide-react';
import type { IngresosEgresosKPIData } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface IngresosEgresosKPICardsProps {
  kpis: IngresosEgresosKPIData;
}

export function IngresosEgresosKPICards({ kpis }: IngresosEgresosKPICardsProps) {
  const formatMonto = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatVariacion = (pct: number | null | undefined) => {
    if (pct === null || pct === undefined) {
      return 'Sin datos mes ant.';
    }
    const sign = pct > 0 ? '+' : '';
    return `${sign}${pct.toFixed(1)}% vs mes ant.`;
  };

  const balanceBadge =
    kpis.balanceNeto > 0
      ? 'Superávit operativo'
      : kpis.balanceNeto < 0
        ? 'Déficit operativo'
        : 'Equilibrio operativo';

  const cards = [
    {
      title: 'Total Ingresos',
      value: formatMonto(kpis.totalIngresos),
      badge: formatVariacion(kpis.variacionIngresosPct),
      badgeColor:
        'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
      icon: ArrowDownLeft,
      cardBg:
        'bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08] border-emerald-500/25 dark:border-emerald-500/30',
      iconBg:
        'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Total Egresos',
      value: formatMonto(kpis.totalEgresos),
      badge: formatVariacion(kpis.variacionEgresosPct),
      badgeColor:
        'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
      icon: ArrowUpRight,
      cardBg:
        'bg-rose-500/[0.04] dark:bg-rose-500/[0.08] border-rose-500/25 dark:border-rose-500/30',
      iconBg:
        'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-400',
    },
    {
      title: 'Balance Neto',
      value: formatMonto(kpis.balanceNeto),
      badge: balanceBadge,
      badgeColor:
        'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25',
      icon: Scale,
      cardBg:
        'bg-blue-500/[0.04] dark:bg-blue-500/[0.08] border-blue-500/25 dark:border-blue-500/30',
      iconBg:
        'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
    },
    {
      title: 'Margen Operativo',
      value: `${kpis.margenOperativo.toFixed(1)}%`,
      badge: 'Objetivo > 65%',
      badgeColor:
        'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
      icon: TrendingUp,
      cardBg:
        'bg-violet-500/[0.04] dark:bg-violet-500/[0.08] border-violet-500/25 dark:border-violet-500/30',
      iconBg:
        'bg-violet-500/10 border-violet-500/25 text-violet-700 dark:text-violet-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Card
            key={i}
            className={`p-4 rounded-2xl border ring-0 gap-0 justify-between transition-all hover:scale-[1.01] shadow-sm ${c.cardBg}`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-muted-foreground">
                {c.title}
              </span>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${c.iconBg}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-3">
              <div className="text-2xl font-extrabold tracking-tight text-foreground font-mono">
                {c.value}
              </div>
              <div className="mt-2 flex items-center">
                <Badge
                  variant="outline"
                  className={`h-auto text-[10px] font-semibold px-2 py-0.5 ${c.badgeColor}`}
                >
                  {c.badge}
                </Badge>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
