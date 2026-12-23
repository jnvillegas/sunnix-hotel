'use client';

import React from 'react';
import { Calendar, Moon, Clock, BedDouble } from 'lucide-react';
import type { TurnosKPIData } from '@/types';
import { Card, CardContent } from '@/components/ui/card';

interface TurnosKPICardsProps {
  kpis: TurnosKPIData;
}

export function TurnosKPICards({ kpis }: TurnosKPICardsProps) {
  const cards = [
    {
      title: 'Reservas del día',
      value: kpis.reservasHoy,
      icon: Calendar,
      cardAccent: 'border-blue-500/20 bg-card',
      iconBg: 'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
    },
    {
      title: 'Pernoctes activos',
      value: kpis.pernoctesActivos,
      icon: Moon,
      cardAccent: 'border-violet-500/20 bg-card',
      iconBg: 'bg-violet-500/10 border-violet-500/25 text-violet-700 dark:text-violet-400',
    },
    {
      title: 'En espera / Check-in',
      value: kpis.enEspera,
      icon: Clock,
      cardAccent: 'border-amber-500/20 bg-card',
      iconBg: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
    },
    {
      title: 'Disponibilidad estimada',
      value: `${kpis.disponibilidadPorcentaje}%`,
      icon: BedDouble,
      cardAccent: 'border-emerald-500/20 bg-card',
      iconBg: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Card
            key={i}
            className={`py-0 rounded-2xl border ring-0 ${c.cardAccent} transition-all hover:scale-[1.01] shadow-sm`}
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
