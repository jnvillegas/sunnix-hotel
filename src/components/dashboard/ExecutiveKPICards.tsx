import React from 'react';
import { BedDouble, Wallet, AlertTriangle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { cn } from 'cn';
import { Card, CardContent } from '@/components/ui/card';
import { badgeVariants } from '@/components/ui/badge';
import {
  getCurrentShift,
  type WorkShiftDefinition,
} from '@/lib/shifts/workShifts';

interface ExecutiveKPICardsProps {
  activeShift?: WorkShiftDefinition;
}

export function ExecutiveKPICards({ activeShift }: ExecutiveKPICardsProps = {}) {
  const currentShift = activeShift ?? getCurrentShift();
  const cards = [
    {
      title: 'Ocupación en vivo',
      value: '67%',
      detail: '8 ocupadas · 4 libres',
      badge: 'Alta rotación',
      badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
      icon: BedDouble,
      cardAccent: 'bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08] border-emerald-500/25 hover:border-emerald-500/45',
      iconBg: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
      link: '/dashboard/habitaciones',
    },
    {
      title: `Caja Turno ${currentShift.nombre}`,
      value: '$ 224.500',
      detail: 'Saldo actual en tiempo real',
      badge: 'Turno abierto',
      badgeColor: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25',
      icon: Wallet,
      cardAccent: 'bg-blue-500/[0.04] dark:bg-blue-500/[0.08] border-blue-500/25 hover:border-blue-500/45',
      iconBg: 'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
      link: '/dashboard/caja',
    },
    {
      title: 'Suites con atención',
      value: '2 Suites',
      detail: 'Suite 103 (12m) · Suite 104 (Cobro)',
      badge: 'Prioridad alta',
      badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
      icon: AlertTriangle,
      cardAccent: 'bg-amber-500/[0.04] dark:bg-amber-500/[0.08] border-amber-500/25 hover:border-amber-500/45',
      iconBg: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
      link: '/dashboard/habitaciones',
    },
    {
      title: 'Housekeeping activo',
      value: '4 Mucamas',
      detail: '2 en limpieza · 2 disponibles',
      badge: 'Promedio 12 min',
      badgeColor: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
      icon: Sparkles,
      cardAccent: 'bg-violet-500/[0.04] dark:bg-violet-500/[0.08] border-violet-500/25 hover:border-violet-500/45',
      iconBg: 'bg-violet-500/10 border-violet-500/25 text-violet-700 dark:text-violet-400',
      link: '/dashboard/limpieza',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Link key={i} href={c.link} className="group block">
            <Card
              className={cn(
                'h-full rounded-2xl border ring-0 py-0 shadow-sm hover:shadow-md transition-all hover:scale-[1.01] cursor-pointer',
                c.cardAccent
              )}
            >
              <CardContent className="p-4 flex flex-col justify-between h-full">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                    {c.title}
                  </span>
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border',
                      c.iconBg
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <div className="mt-3">
                  <div className="text-2xl font-extrabold tracking-tight text-card-foreground font-mono">
                    {c.value}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 font-medium">
                    {c.detail}
                  </div>
                  <div className="mt-2.5 flex items-center">
                    <span
                      className={cn(
                        badgeVariants({ variant: 'outline' }),
                        'text-[10px] font-semibold',
                        c.badgeColor
                      )}
                    >
                      {c.badge}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
