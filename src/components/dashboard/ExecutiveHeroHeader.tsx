import React from 'react';
import Link from 'next/link';
import { Wallet, Sparkles, Plus, Calendar } from 'lucide-react';
import { cn } from 'cn';
import { badgeVariants } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';

export function ExecutiveHeroHeader() {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Centro de control general
          </h1>
          <span
            className={cn(
              badgeVariants({ variant: 'outline' }),
              'px-2.5 py-0.5 text-[10px] font-mono font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25'
            )}
          >
            VISIÓN 360°
          </span>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Supervisión integral en tiempo real: ocupación, recaudación de turno, alertas operativas y personal.
        </p>
      </div>

      {/* Quick Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
        <Link
          href="/dashboard/habitaciones"
          className={cn(
            buttonVariants({ variant: 'default', size: 'lg' }),
            'h-10 gap-2 px-4 rounded-xl font-semibold text-xs sm:text-sm shadow-sm cursor-pointer'
          )}
        >
          <Plus className="w-4 h-4" />
          <span>Registrar estadía</span>
        </Link>

        <Link
          href="/dashboard/turnos"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            'h-10 gap-2 px-3.5 rounded-xl bg-card hover:bg-accent text-card-foreground border-border font-medium text-xs sm:text-sm cursor-pointer'
          )}
        >
          <Calendar className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          <span>Reservas</span>
        </Link>

        <Link
          href="/dashboard/caja"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            'h-10 gap-2 px-3.5 rounded-xl bg-card hover:bg-accent text-card-foreground border-border font-medium text-xs sm:text-sm cursor-pointer'
          )}
        >
          <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Caja turno</span>
        </Link>

        <Link
          href="/dashboard/limpieza"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            'h-10 gap-2 px-3.5 rounded-xl bg-card hover:bg-accent text-card-foreground border-border font-medium text-xs sm:text-sm cursor-pointer'
          )}
        >
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>Limpieza</span>
        </Link>
      </div>
    </div>
  );
}
