'use client';

import React from 'react';
import { BedDouble, Sparkles, Wrench, DoorOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { LimpiezaKPIData } from '@/types';

interface LimpiezaKPICardsProps {
  kpis: LimpiezaKPIData;
}

export function LimpiezaKPICards({ kpis }: LimpiezaKPICardsProps) {
  const cards = [
    {
      title: 'Total habitaciones',
      value: kpis.total,
      icon: BedDouble,
      iconBg: 'bg-purple-500/10 border-purple-500/25 text-purple-700 dark:text-purple-400',
    },
    {
      title: 'Disponibles',
      value: kpis.disponibles,
      icon: DoorOpen,
      iconBg: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Ocupadas',
      value: kpis.ocupadas,
      icon: BedDouble,
      iconBg: 'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
    },
    {
      title: 'En limpieza',
      value: kpis.enLimpieza,
      icon: Sparkles,
      iconBg: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
    },
    {
      title: 'Mantenimiento',
      value: kpis.mantenimiento,
      icon: Wrench,
      iconBg: 'bg-pink-500/10 border-pink-500/25 text-pink-700 dark:text-pink-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Card
            key={i}
            className="py-0 gap-0 rounded-2xl border border-border ring-0 bg-card shadow-sm transition-all hover:scale-[1.01]"
          >
            <CardContent className="p-4 flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${c.iconBg}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-extrabold tracking-tight text-foreground">
                  {c.value}
                </div>
                <div className="text-[11px] font-medium text-muted-foreground mt-0.5">
                  {c.title}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
