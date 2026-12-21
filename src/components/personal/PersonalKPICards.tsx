'use client';

import React from 'react';
import { Users, ShieldCheck, Headset, Sparkles } from 'lucide-react';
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
      cardBg: 'bg-[#0e2124] border-[#163a3d]',
      iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      valueColor: 'text-white',
    },
    {
      title: 'Encargada',
      value: kpis.encargadas,
      icon: ShieldCheck,
      cardBg: 'bg-[#101c38] border-[#1d3161]',
      iconBg: 'bg-blue-500/15 border-blue-500/30 text-blue-400',
      valueColor: 'text-white',
    },
    {
      title: 'Recepcionistas',
      value: kpis.recepcionistas,
      icon: Headset,
      cardBg: 'bg-[#0e2124] border-[#163a3d]',
      iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      valueColor: 'text-white',
    },
    {
      title: 'Mucamas',
      value: kpis.mucamas,
      icon: Sparkles,
      cardBg: 'bg-[#26151f] border-[#491f34]',
      iconBg: 'bg-pink-500/15 border-pink-500/30 text-pink-400',
      valueColor: 'text-white',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div
            key={i}
            className={`p-4 rounded-2xl border ${c.cardBg} flex items-center gap-3.5 transition-all hover:scale-[1.01] shadow-lg`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${c.iconBg}`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className={`text-2xl font-extrabold tracking-tight ${c.valueColor}`}>
                {c.value}
              </div>
              <div className="text-[11px] font-medium text-zinc-400 mt-0.5">
                {c.title}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
