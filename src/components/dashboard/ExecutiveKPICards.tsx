import React from 'react';
import { BedDouble, Wallet, AlertTriangle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { cn } from 'cn';
import { Card, CardContent } from '@/components/ui/card';
import { badgeVariants } from '@/components/ui/badge';
import type {
  CajaPorTurnoData,
  ControlLimpiezaData,
  HabitacionCardData,
} from '@/types';
import type { NotificacionOperativa } from '@/actions/notificaciones';
import {
  getCurrentShift,
  type WorkShiftDefinition,
} from '@/lib/shifts/workShifts';

interface ExecutiveKPICardsProps {
  activeShift?: WorkShiftDefinition;
  rooms: HabitacionCardData[];
  cajaData: CajaPorTurnoData;
  notificaciones: NotificacionOperativa[];
  limpiezaData: ControlLimpiezaData;
}

function formatCurrency(amount: number): string {
  return `$ ${amount.toLocaleString('es-AR')}`;
}

export function ExecutiveKPICards({
  activeShift,
  rooms,
  cajaData,
  notificaciones,
  limpiezaData,
}: ExecutiveKPICardsProps) {
  const currentShift = activeShift ?? getCurrentShift();

  // 1. Ocupación en vivo
  const totalRooms = rooms.length;
  const occupiedCount = rooms.filter(
    (r) =>
      r.estado_actual === 'OCUPADA' ||
      r.estado_actual === 'POR_VENCER' ||
      r.estado_actual === 'EN_COBRO'
  ).length;
  const freeCount = rooms.filter((r) => r.estado_actual === 'LIBRE').length;
  const occupancyPct =
    totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

  const occupancyBadge =
    occupiedCount === 0
      ? 'Sin ocupación'
      : occupancyPct >= 70
        ? 'Alta rotación'
        : occupancyPct >= 35
          ? 'Moderada'
          : 'Baja';

  const occupancyDetail = `${occupiedCount} ${
    occupiedCount === 1 ? 'ocupada' : 'ocupadas'
  } · ${freeCount} ${freeCount === 1 ? 'libre' : 'libres'}`;

  // 2. Caja del turno
  const isBlindHidden = Boolean(cajaData.modoArqueoCiegoOculto);
  const cajaValue = isBlindHidden
    ? 'Oculto'
    : formatCurrency(cajaData.saldoActual);
  const cajaDetail = isBlindHidden
    ? 'Arqueo ciego activo'
    : cajaData.esCajaAbierta
      ? 'Saldo actual en tiempo real'
      : 'Sin caja abierta en el turno';
  const cajaBadge = cajaData.esCajaAbierta ? 'Turno abierto' : 'Caja cerrada';
  const cajaBadgeColor = cajaData.esCajaAbierta
    ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25'
    : 'bg-muted text-muted-foreground border-border';

  // 3. Suites con atención
  const attentionItems: Array<{ id: string; label: string }> = [];
  const seenRoomIds = new Set<string>();

  for (const notif of notificaciones) {
    let tag: string | null = null;
    if (notif.id.startsWith('vencida-')) tag = 'Vencida';
    else if (notif.id.startsWith('por-vencer-')) tag = 'Por vencer';
    else if (notif.id.startsWith('cobro-')) tag = 'Cobro';
    if (!tag) continue;

    const matchedRoom = rooms.find((r) => notif.id.includes(`-${r.id}`));
    const key = matchedRoom?.id ?? notif.id;
    if (seenRoomIds.has(key)) continue;
    seenRoomIds.add(key);

    const roomLabel = matchedRoom
      ? `Hab. ${matchedRoom.numero}`
      : notif.titulo.split(' · ')[0];
    attentionItems.push({ id: key, label: `${roomLabel} (${tag})` });
  }

  for (const room of rooms) {
    if (seenRoomIds.has(room.id)) continue;
    if (room.estado_actual === 'POR_VENCER' || room.estado_actual === 'EN_COBRO') {
      seenRoomIds.add(room.id);
      const tag = room.estado_actual === 'EN_COBRO' ? 'Cobro' : 'Por vencer';
      attentionItems.push({ id: room.id, label: `Hab. ${room.numero} (${tag})` });
    }
  }

  const attentionCount = attentionItems.length;
  const attentionValue =
    attentionCount === 1 ? '1 Suite' : `${attentionCount} Suites`;
  const attentionDetail =
    attentionCount === 0
      ? 'Todo en orden'
      : attentionItems
          .slice(0, 2)
          .map((item) => item.label)
          .join(' · ') +
        (attentionCount > 2 ? ` · +${attentionCount - 2} más` : '');
  const attentionBadge = attentionCount === 0 ? 'Sin alertas' : 'Prioridad alta';
  const attentionBadgeColor =
    attentionCount === 0
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
      : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25';

  // 4. Housekeeping activo
  const mucamasCount = limpiezaData.personalMucamas.length;
  const enLimpiezaCount = limpiezaData.kpis.enLimpieza;
  const housekeepingValue =
    mucamasCount === 0
      ? 'Sin mucamas'
      : mucamasCount === 1
        ? '1 Mucama'
        : `${mucamasCount} Mucamas`;
  const housekeepingDetail =
    enLimpiezaCount === 0
      ? 'Sin habitaciones en limpieza'
      : enLimpiezaCount === 1
        ? '1 habitación en limpieza'
        : `${enLimpiezaCount} habitaciones en limpieza`;
  const housekeepingBadge =
    enLimpiezaCount === 0
      ? 'Sin pendientes'
      : enLimpiezaCount === 1
        ? '1 pendiente'
        : `${enLimpiezaCount} pendientes`;

  const cards = [
    {
      title: 'Ocupación en vivo',
      value: `${occupancyPct}%`,
      detail: occupancyDetail,
      badge: occupancyBadge,
      badgeColor:
        'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
      icon: BedDouble,
      cardAccent:
        'bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08] border-emerald-500/25 hover:border-emerald-500/45',
      iconBg:
        'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
      link: '/dashboard/habitaciones',
    },
    {
      title: `Caja Turno ${currentShift.nombre}`,
      value: cajaValue,
      detail: cajaDetail,
      badge: cajaBadge,
      badgeColor: cajaBadgeColor,
      icon: Wallet,
      cardAccent:
        'bg-blue-500/[0.04] dark:bg-blue-500/[0.08] border-blue-500/25 hover:border-blue-500/45',
      iconBg: 'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
      link: '/dashboard/caja',
    },
    {
      title: 'Suites con atención',
      value: attentionValue,
      detail: attentionDetail,
      badge: attentionBadge,
      badgeColor: attentionBadgeColor,
      icon: AlertTriangle,
      cardAccent:
        'bg-amber-500/[0.04] dark:bg-amber-500/[0.08] border-amber-500/25 hover:border-amber-500/45',
      iconBg: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
      link: '/dashboard/habitaciones',
    },
    {
      title: 'Housekeeping activo',
      value: housekeepingValue,
      detail: housekeepingDetail,
      badge: housekeepingBadge,
      badgeColor:
        'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
      icon: Sparkles,
      cardAccent:
        'bg-violet-500/[0.04] dark:bg-violet-500/[0.08] border-violet-500/25 hover:border-violet-500/45',
      iconBg:
        'bg-violet-500/10 border-violet-500/25 text-violet-700 dark:text-violet-400',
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
                  <div className="text-[11px] text-muted-foreground mt-1 font-medium truncate">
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
