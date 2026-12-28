import React from 'react';
import Link from 'next/link';
import { cn } from 'cn';
import { Card, CardHeader, CardTitle, CardAction, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  formatShiftOptionLabel,
  getCurrentShift,
  type WorkShiftDefinition,
} from '@/lib/shifts/workShifts';
import {
  AlertTriangle,
  CreditCard,
  Sparkles,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  Coffee,
  CheckCircle2,
} from 'lucide-react';

interface ExecutiveAlertsTimelineProps {
  activeShift?: WorkShiftDefinition;
}

export function ExecutiveAlertsTimeline({
  activeShift,
}: ExecutiveAlertsTimelineProps = {}) {
  const currentShift = activeShift ?? getCurrentShift();
  const alerts = [
    {
      id: 'alt-1',
      suite: '14',
      tipo: 'POR_VENCER',
      title: 'Turno por vencer (12 min restantes)',
      desc: 'Habitación 14 (Swinger). Avisar al huésped por interfono para confirmar extensión o salida.',
      badge: 'Urgente',
      badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
      icon: AlertTriangle,
      iconColor: 'text-amber-600 dark:text-amber-400',
      actionLabel: 'Ver en Rack',
      actionUrl: '/dashboard/habitaciones',
    },
    {
      id: 'alt-2',
      suite: '18',
      tipo: 'EN_COBRO',
      title: 'Salida solicitada · Pre-cuenta lista',
      desc: 'Habitación 18 (Superior). Total $ 25.500 (Estadía $ 22.000 + Consumos kiosco $ 3.500). Cobro pendiente.',
      badge: 'Cobro',
      badgeColor: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
      icon: CreditCard,
      iconColor: 'text-violet-600 dark:text-violet-400',
      actionLabel: 'Cobrar ahora',
      actionUrl: '/dashboard/habitaciones',
    },
    {
      id: 'alt-3',
      suite: '16',
      tipo: 'LIMPIEZA',
      title: 'Limpieza prioritaria en espera',
      desc: 'Habitación 16 (Estándar) desocupada hace 14 min. Asignar mucama disponible para volver a dejarla Libre.',
      badge: 'Mucamas',
      badgeColor: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25',
      icon: Sparkles,
      iconColor: 'text-cyan-600 dark:text-cyan-400',
      actionLabel: 'Asignar',
      actionUrl: '/dashboard/limpieza',
    },
  ];

  const recentEvents = [
    {
      hora: '18:15',
      titulo: 'Egreso de caja por insumos',
      monto: '- $ 12.000',
      tipo: 'EGRESO',
      icono: ArrowUpRight,
      color: 'text-red-600 dark:text-rose-400',
      operador: 'Lucía Díaz',
    },
    {
      hora: '17:05',
      titulo: 'Cobro estadía 1½ h · Hab. 26 (Zen)',
      monto: '+ $ 16.000',
      tipo: 'INGRESO',
      icono: ArrowDownLeft,
      color: 'text-emerald-700 dark:text-emerald-400',
      operador: 'Lucía Díaz',
    },
    {
      hora: '16:40',
      titulo: 'Cobro estadía 3 h · Hab. 21 (Temática)',
      monto: '+ $ 20.000',
      tipo: 'INGRESO',
      icono: ArrowDownLeft,
      color: 'text-emerald-700 dark:text-emerald-400',
      operador: 'Lucía Díaz',
    },
    {
      hora: '15:45',
      titulo: 'Comanda Kiosco despachada · Hab. 12',
      monto: '+ $ 3.000',
      tipo: 'INGRESO',
      icono: Coffee,
      color: 'text-blue-700 dark:text-blue-400',
      operador: 'Lucía Díaz',
    },
    {
      hora: '15:10',
      titulo: 'Check-in express 1½ h · Hab. 14 (Swinger)',
      monto: '+ $ 33.000',
      tipo: 'INGRESO',
      icono: CheckCircle2,
      color: 'text-emerald-700 dark:text-emerald-400',
      operador: 'Lucía Díaz',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Col 1: Alertas y Prioridades Operativas */}
      <Card className="rounded-2xl border border-border ring-0 py-0 shadow-sm justify-between">
        <div>
          <CardHeader className="px-5 pt-5 pb-3 border-b border-border flex flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <CardTitle className="text-sm font-bold text-card-foreground tracking-tight">
                Alertas y prioridades del turno
              </CardTitle>
            </div>
            <CardAction>
              <Badge
                variant="outline"
                className="text-[10px] font-mono font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
              >
                3 pendientes
              </Badge>
            </CardAction>
          </CardHeader>

          <CardContent className="p-5 pt-4 space-y-3">
            {alerts.map((alt) => {
              const Icon = alt.icon;

              return (
                <div
                  key={alt.id}
                  className="p-3.5 rounded-xl bg-muted/40 dark:bg-background/60 border border-border flex flex-wrap sm:flex-nowrap items-start justify-between gap-3 hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-secondary border border-border shrink-0 mt-0.5">
                      <Icon className={`w-4 h-4 ${alt.iconColor}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-foreground text-xs">
                          {alt.title}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn('h-4 px-1.5 text-[9px] font-bold', alt.badgeColor)}
                        >
                          {alt.badge}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        {alt.desc}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={alt.actionUrl}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'xs' }),
                      'shrink-0 h-7 px-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground border-primary/25 text-[10px] font-semibold cursor-pointer'
                    )}
                  >
                    {alt.actionLabel}
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </div>

        <CardFooter className="px-5 py-3 border-t border-border bg-muted/30 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Actualizado en tiempo real</span>
          <Link href="/dashboard/habitaciones" className="text-primary hover:underline font-medium">
            Gestionar habitaciones →
          </Link>
        </CardFooter>
      </Card>

      {/* Col 2: Timeline de Actividad Reciente */}
      <Card className="rounded-2xl border border-border ring-0 py-0 shadow-sm justify-between">
        <div>
          <CardHeader className="px-5 pt-5 pb-3 border-b border-border flex flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm font-bold text-card-foreground tracking-tight">
                Actividad reciente del turno
              </CardTitle>
            </div>
            <CardAction>
              <Link
                href="/dashboard/ingresos-egresos"
                className="text-xs text-primary hover:text-primary/80 font-semibold transition-colors"
              >
                Ver libro mayor →
              </Link>
            </CardAction>
          </CardHeader>

          <CardContent className="p-5 pt-4 space-y-3">
            {recentEvents.map((evt, idx) => {
              const Icon = evt.icono;

              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-muted/40 dark:bg-background/60 border border-border flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {evt.hora} hs
                    </span>
                    <div className="p-1.5 rounded-lg bg-secondary border border-border">
                      <Icon className={`w-3.5 h-3.5 ${evt.color}`} />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-foreground">
                        {evt.titulo}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Operador: {evt.operador}
                      </div>
                    </div>
                  </div>

                  <span className={`font-mono text-xs font-bold shrink-0 ${evt.color}`}>
                    {evt.monto}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </div>

        <CardFooter className="px-5 py-3 border-t border-border bg-muted/30 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Turno {formatShiftOptionLabel(currentShift)}</span>
          <Link href="/dashboard/caja" className="text-primary hover:underline font-medium">
            Ver detalle de caja →
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
