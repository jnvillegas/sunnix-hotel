'use client';

import React from 'react';
import { Bed, BedDouble, Sparkles, Wrench } from 'lucide-react';
import type { RackKPIs } from '@/types';
import { Card } from '@/components/ui/card';

interface HabitacionesKPICardsProps {
  kpis: RackKPIs;
  activeFilter: string;
  onSelectFilter: (filter: string) => void;
}

export function HabitacionesKPICards({
  kpis,
  activeFilter,
  onSelectFilter,
}: HabitacionesKPICardsProps) {
  const cards = [
    {
      id: 'TODOS',
      label: 'Total habitaciones',
      count: kpis.total,
      icon: BedDouble,
      iconColor: 'text-purple-600 dark:text-purple-400',
      iconBg: 'bg-purple-500/10 border-purple-500/25',
      borderActive: 'border-purple-500 ring-1 ring-purple-500/40',
    },
    {
      id: 'LIBRE',
      label: 'Disponibles',
      count: kpis.libres,
      icon: Bed,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-500/10 border-emerald-500/25',
      borderActive: 'border-emerald-500 ring-1 ring-emerald-500/40',
    },
    {
      id: 'OCUPADA',
      label: 'Ocupadas',
      count: kpis.ocupadas + kpis.por_vencer,
      icon: BedDouble,
      iconColor: 'text-blue-600 dark:text-blue-400',
      iconBg: 'bg-blue-500/10 border-blue-500/25',
      borderActive: 'border-blue-500 ring-1 ring-blue-500/40',
    },
    {
      id: 'LIMPIEZA',
      label: 'Limpieza / Ventilación',
      count: kpis.limpieza,
      icon: Sparkles,
      iconColor: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-500/10 border-amber-500/25',
      borderActive: 'border-amber-500 ring-1 ring-amber-500/40',
    },
    {
      id: 'MANTENIMIENTO',
      label: 'Mantenimiento',
      count: kpis.mantenimiento,
      icon: Wrench,
      iconColor: 'text-pink-600 dark:text-pink-400',
      iconBg: 'bg-pink-500/10 border-pink-500/25',
      borderActive: 'border-pink-500 ring-1 ring-pink-500/40',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      {cards.map((c) => {
        const Icon = c.icon;
        const isActive = activeFilter === c.id;

        return (
          <Card
            key={c.id}
            onClick={() => onSelectFilter(c.id)}
            className={`p-3.5 gap-0 flex-row items-center justify-between rounded-2xl bg-card text-card-foreground border ring-0 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md ${
              isActive
                ? c.borderActive
                : 'border-border hover:border-foreground/25'
            }`}
          >
            <div>
              <p className="text-xl font-bold font-mono text-card-foreground leading-tight">
                {c.count}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
                {c.label}
              </p>
            </div>
            <div className={`p-2.5 rounded-xl border ${c.iconBg} ${c.iconColor}`}>
              <Icon className="w-4 h-4" />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
