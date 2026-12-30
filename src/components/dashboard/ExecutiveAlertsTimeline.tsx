import React from 'react';
import Link from 'next/link';
import { cn } from 'cn';
import {
  Card,
  CardHeader,
  CardTitle,
  CardAction,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import type { CajaPorTurnoData } from '@/types';
import type { NotificacionOperativa } from '@/actions/notificaciones';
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
  CheckCircle2,
  Wrench,
} from 'lucide-react';

interface ExecutiveAlertsTimelineProps {
  activeShift?: WorkShiftDefinition;
  notificaciones: NotificacionOperativa[];
  cajaData: CajaPorTurnoData;
}

function getAlertVisuals(notif: NotificacionOperativa) {
  if (notif.id.startsWith('vencida-')) {
    return {
      badge: 'Vencida',
      badgeColor:
        'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25',
      icon: AlertTriangle,
      iconColor: 'text-red-600 dark:text-red-400',
      actionLabel: 'Ver en Rack',
    };
  }
  if (notif.id.startsWith('por-vencer-')) {
    return {
      badge: 'Urgente',
      badgeColor:
        'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
      icon: AlertTriangle,
      iconColor: 'text-amber-600 dark:text-amber-400',
      actionLabel: 'Ver en Rack',
    };
  }
  if (notif.id.startsWith('cobro-')) {
    return {
      badge: 'Cobro',
      badgeColor:
        'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
      icon: CreditCard,
      iconColor: 'text-violet-600 dark:text-violet-400',
      actionLabel: 'Cobrar ahora',
    };
  }
  if (notif.id.startsWith('limpieza-')) {
    return {
      badge: 'Mucamas',
      badgeColor:
        'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25',
      icon: Sparkles,
      iconColor: 'text-cyan-600 dark:text-cyan-400',
      actionLabel: 'Ver limpieza',
    };
  }
  if (notif.id.startsWith('mantenimiento-')) {
    return {
      badge: 'Mantenimiento',
      badgeColor:
        'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
      icon: Wrench,
      iconColor: 'text-amber-600 dark:text-amber-400',
      actionLabel: 'Ver en Rack',
    };
  }

  return {
    badge: notif.severidad === 'critical' ? 'Crítica' : notif.severidad === 'warning' ? 'Atención' : 'Info',
    badgeColor:
      notif.severidad === 'critical'
        ? 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25'
        : notif.severidad === 'warning'
          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
          : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25',
    icon: AlertTriangle,
    iconColor:
      notif.severidad === 'critical'
        ? 'text-red-600 dark:text-red-400'
        : 'text-amber-600 dark:text-amber-400',
    actionLabel: 'Ver detalle',
  };
}

export function ExecutiveAlertsTimeline({
  activeShift,
  notificaciones,
  cajaData,
}: ExecutiveAlertsTimelineProps) {
  const currentShift = activeShift ?? getCurrentShift();
  const visibleAlerts = notificaciones.slice(0, 6);
  const recentMovements = cajaData.movimientos.slice(0, 6);
  const isBlindHidden = Boolean(cajaData.modoArqueoCiegoOculto);

  const alertsCountLabel =
    notificaciones.length === 0
      ? 'Sin alertas'
      : notificaciones.length === 1
        ? '1 pendiente'
        : `${notificaciones.length} pendientes`;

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
                className={cn(
                  'text-[10px] font-mono font-semibold',
                  notificaciones.length === 0
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                )}
              >
                {alertsCountLabel}
              </Badge>
            </CardAction>
          </CardHeader>

          <CardContent className="p-5 pt-4 space-y-3">
            {visibleAlerts.length === 0 ? (
              <div className="py-8 px-4 rounded-xl bg-muted/30 border border-dashed border-border text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <div className="text-xs font-semibold text-foreground">
                  Sin alertas operativas
                </div>
                <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                  Todas las habitaciones y estadías se encuentran en orden en este momento.
                </p>
              </div>
            ) : (
              visibleAlerts.map((notif) => {
                const visuals = getAlertVisuals(notif);
                const Icon = visuals.icon;

                return (
                  <div
                    key={notif.id}
                    className="p-3.5 rounded-xl bg-muted/40 dark:bg-background/60 border border-border flex flex-wrap sm:flex-nowrap items-start justify-between gap-3 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-secondary border border-border shrink-0 mt-0.5">
                        <Icon className={`w-4 h-4 ${visuals.iconColor}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground text-xs">
                            {notif.titulo}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn(
                              'h-4 px-1.5 text-[9px] font-bold',
                              visuals.badgeColor
                            )}
                          >
                            {visuals.badge}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                          {notif.descripcion}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={notif.href}
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'xs' }),
                        'shrink-0 h-7 px-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground border-primary/25 text-[10px] font-semibold cursor-pointer'
                      )}
                    >
                      {visuals.actionLabel}
                    </Link>
                  </div>
                );
              })
            )}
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
            {cajaData.esAdmin && (
              <CardAction>
                <Link
                  href="/dashboard/ingresos-egresos"
                  className="text-xs text-primary hover:text-primary/80 font-semibold transition-colors"
                >
                  Ver libro mayor →
                </Link>
              </CardAction>
            )}
          </CardHeader>

          <CardContent className="p-5 pt-4 space-y-3">
            {recentMovements.length === 0 ? (
              <div className="py-8 px-4 rounded-xl bg-muted/30 border border-dashed border-border text-center space-y-2">
                <Clock className="w-7 h-7 text-muted-foreground mx-auto" />
                <div className="text-xs font-semibold text-foreground">
                  Sin movimientos registrados
                </div>
                <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                  {cajaData.esCajaAbierta
                    ? 'Los cobros de estadías y movimientos de caja del turno aparecerán aquí.'
                    : 'No hay movimientos registrados para el turno actual.'}
                </p>
              </div>
            ) : (
              recentMovements.map((mov) => {
                const isEgreso = mov.tipo === 'EGRESO';
                const Icon = isEgreso ? ArrowUpRight : ArrowDownLeft;
                const colorClass = isEgreso
                  ? 'text-red-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400';
                const titulo = mov.habitacionNumero
                  ? `${mov.concepto} · Hab. ${mov.habitacionNumero}`
                  : mov.concepto;
                const montoDisplay = isBlindHidden
                  ? 'Oculto'
                  : `${isEgreso ? '- ' : '+ '}$ ${mov.importe.toLocaleString('es-AR')}`;

                return (
                  <div
                    key={mov.id}
                    className="p-3 rounded-xl bg-muted/40 dark:bg-background/60 border border-border flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {mov.horaStr} hs
                      </span>
                      <div className="p-1.5 rounded-lg bg-secondary border border-border">
                        <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-foreground">
                          {titulo}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Operador: {mov.usuarioNombre} · {mov.medioPago}
                        </div>
                      </div>
                    </div>

                    <span
                      className={cn(
                        'font-mono text-xs font-bold shrink-0',
                        isBlindHidden ? 'text-muted-foreground' : colorClass
                      )}
                    >
                      {montoDisplay}
                    </span>
                  </div>
                );
              })
            )}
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
