import React from 'react';
import Link from 'next/link';
import { BedDouble, ArrowRight, Clock } from 'lucide-react';
import { cn } from 'cn';
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/card';
import { badgeVariants } from '@/components/ui/badge';
import type { HabitacionCardData } from '@/types';

interface ExecutiveMiniRackProps {
  rooms: HabitacionCardData[];
}

export function ExecutiveMiniRack({ rooms }: ExecutiveMiniRackProps) {
  const getBadgeStyle = (estado: string) => {
    switch (estado) {
      case 'LIBRE':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25';
      case 'OCUPADA':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25';
      case 'POR_VENCER':
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 animate-pulse';
      case 'EN_COBRO':
        return 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25';
      case 'LIMPIEZA':
        return 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25';
      case 'MANTENIMIENTO':
        return 'bg-muted text-muted-foreground border-border';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getLabel = (estado: string) => {
    switch (estado) {
      case 'LIBRE': return 'Disponible';
      case 'OCUPADA': return 'Ocupada';
      case 'POR_VENCER': return 'Por Vencer';
      case 'EN_COBRO': return 'En Cobro';
      case 'LIMPIEZA': return 'En Limpieza';
      case 'MANTENIMIENTO': return 'Mantenimiento';
      default: return estado;
    }
  };

  return (
    <Card className="rounded-2xl border border-border ring-0 py-0 shadow-sm">
      <CardHeader className="px-5 pt-5 pb-3 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2">
          <BedDouble className="w-4 h-4 text-primary" />
          <CardTitle className="text-sm font-bold text-card-foreground tracking-tight">
            Estado táctico de suites (Mini-Rack)
          </CardTitle>
        </div>

        <CardAction>
          <Link
            href="/dashboard/habitaciones"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            <span>Ir al Rack Completo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="p-5 pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {rooms.map((room) => {
            const isOcupada = room.estado_actual === 'OCUPADA' || room.estado_actual === 'POR_VENCER' || room.estado_actual === 'EN_COBRO';
            const badgeClass = getBadgeStyle(room.estado_actual);
            const label = getLabel(room.estado_actual);

            return (
              <Link
                key={room.id}
                href="/dashboard/habitaciones"
                className="p-3 rounded-xl bg-muted/40 dark:bg-background/60 border border-border hover:border-primary/40 hover:bg-accent/50 transition-all hover:scale-[1.02] flex flex-col justify-between group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-black text-foreground group-hover:text-primary transition-colors">
                    {room.numero}
                  </span>
                  <span
                    className={cn(
                      badgeVariants({ variant: 'outline' }),
                      'text-[10px] font-bold',
                      badgeClass
                    )}
                  >
                    {label}
                  </span>
                </div>

                <div className="mt-2 text-[11px] text-muted-foreground truncate">
                  {room.categoria.nombre}
                </div>

                <div className="mt-2 pt-2 border-t border-border/60 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                  {isOcupada ? (
                    <span className="text-foreground/80 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5 text-primary" />
                      Turno activo
                    </span>
                  ) : (
                    <span>Lista para asignar</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
