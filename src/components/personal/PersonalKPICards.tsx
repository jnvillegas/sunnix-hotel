'use client';

import React from 'react';
import { Users, ShieldCheck, Headset, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { PersonalKPIData } from '@/types';

interface PersonalKPICardsProps {
  kpis: PersonalKPIData;
}

export function PersonalKPICards({ kpis }: PersonalKPICardsProps) {
  const cards = [
    {
      title: 'Personal total',
      value: kpis.total,
      icon: Users,
      iconBg:
        'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Encargada',
      value: kpis.encargadas,
      icon: ShieldCheck,
      iconBg:
        'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
    },
    {
      title: 'Recepcionistas',
      value: kpis.recepcionistas,
      icon: Headset,
      iconBg:
        'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Mucamas',
      value: kpis.mucamas,
      icon: Sparkles,
      iconBg:
        'bg-pink-500/10 border-pink-500/25 text-pink-700 dark:text-pink-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Card
            key={i}
            className="p-4 rounded-2xl border border-border bg-card flex-row items-center gap-3.5 transition-all hover:scale-[1.01] shadow-sm ring-0"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${c.iconBg}`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-card-foreground">
                {c.value}
              </div>
              <div className="text-[11px] font-medium text-muted-foreground mt-0.5">
                {c.title}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
