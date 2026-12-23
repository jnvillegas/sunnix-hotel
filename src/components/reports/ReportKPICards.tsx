'use client';

import React from 'react';
import { DollarSign, TrendingUp, BedDouble, Users } from 'lucide-react';
import type { ReporteKPIs } from '@/types';
import { Card, CardContent } from '@/components/ui/card';

interface ReportKPICardsProps {
  kpis: ReporteKPIs;
}

export function ReportKPICards({ kpis }: ReportKPICardsProps) {
  const cards = [
    {
      title: 'Ingresos del período',
      value: `$ ${kpis.ingresos.valor.toLocaleString('es-AR')}`,
      variation: `↑ ${kpis.ingresos.variacionPorcentaje}% vs. mes anterior`,
      isPositive: true,
      icon: DollarSign,
      iconBg: 'bg-emerald-500/10 border-emerald-500/25',
      iconColor: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Egresos del período',
      value: `$ ${kpis.egresos.valor.toLocaleString('es-AR')}`,
      variation: `↑ ${kpis.egresos.variacionPorcentaje}% vs. mes anterior`,
      isPositive: false,
      icon: TrendingUp,
      iconBg: 'bg-pink-500/10 border-pink-500/25',
      iconColor: 'text-pink-700 dark:text-pink-400',
    },
    {
      title: 'Ocupación promedio',
      value: `${kpis.ocupacionPromedio.valor}%`,
      variation: `↑ ${kpis.ocupacionPromedio.variacionPorcentaje}% vs. mes anterior`,
      isPositive: true,
      icon: BedDouble,
      iconBg: 'bg-blue-500/10 border-blue-500/25',
      iconColor: 'text-blue-700 dark:text-blue-400',
    },
    {
      title: 'Personal activo',
      value: `${kpis.personalActivo}`,
      variation: '— Sin cambios',
      isNeutral: true,
      icon: Users,
      iconBg: 'bg-violet-500/10 border-violet-500/25',
      iconColor: 'text-violet-700 dark:text-violet-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;

        return (
          <Card
            key={c.title}
            className="py-0 rounded-2xl border border-border ring-0 shadow-sm hover:shadow-md transition-shadow"
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-2xl font-bold font-mono tracking-tight text-foreground">
                  {c.value}
                </p>
                <p className="text-xs text-muted-foreground font-medium">{c.title}</p>
                <p
                  className={`text-[11px] font-mono font-medium flex items-center gap-1 ${
                    c.isNeutral
                      ? 'text-muted-foreground'
                      : c.isPositive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-pink-700 dark:text-pink-400'
                  }`}
                >
                  {c.variation}
                </p>
              </div>

              <div className={`p-3 rounded-2xl border ${c.iconBg} ${c.iconColor}`}>
                <Icon className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
