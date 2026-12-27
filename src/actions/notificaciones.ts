'use server';

import { requireOperatorSession } from '@/lib/auth/sessionGuard';
import { getHabitacionesRack } from '@/actions/rack';

export type NotificacionSeveridad = 'critical' | 'warning' | 'info';

export interface NotificacionOperativa {
  id: string;
  titulo: string;
  descripcion: string;
  severidad: NotificacionSeveridad;
  href: string;
  timestamp: string;
}

const SEVERIDAD_ORDER: Record<NotificacionSeveridad, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const MINUTOS_AVISO_VENCIMIENTO = 20;

function formatElapsedMinutes(diffMinutes: number): string {
  const abs = Math.max(1, Math.round(Math.abs(diffMinutes)));
  if (abs < 60) {
    return `${abs} min`;
  }
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  return mins > 0 ? `${hours} h ${mins} min` : `${hours} h`;
}

/**
 * Derives operational alerts from the current state of rooms and active stays.
 */
export async function getNotificacionesOperativasAction(): Promise<NotificacionOperativa[]> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  const habitaciones = await getHabitacionesRack();
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const notificaciones: NotificacionOperativa[] = [];

  for (const hab of habitaciones) {
    const { numero, estado_actual, categoria, estadia_activa } = hab;

    if (
      estadia_activa &&
      (estado_actual === 'OCUPADA' ||
        estado_actual === 'POR_VENCER' ||
        estado_actual === 'EN_COBRO')
    ) {
      const vencimientoMs = new Date(estadia_activa.fecha_vencimiento_estimada).getTime();
      const diffMinutes = (vencimientoMs - now) / 60000;

      if (!Number.isNaN(vencimientoMs) && diffMinutes <= 0) {
        notificaciones.push({
          id: `vencida-${hab.id}-${estadia_activa.id}`,
          titulo: `Hab. ${numero} · Tiempo vencido`,
          descripcion: `Venció hace ${formatElapsedMinutes(diffMinutes)} (${categoria.nombre}).`,
          severidad: 'critical',
          href: '/dashboard/habitaciones',
          timestamp: estadia_activa.fecha_vencimiento_estimada,
        });
        continue;
      }

      if (
        estado_actual === 'POR_VENCER' ||
        (!Number.isNaN(vencimientoMs) && diffMinutes <= MINUTOS_AVISO_VENCIMIENTO)
      ) {
        notificaciones.push({
          id: `por-vencer-${hab.id}-${estadia_activa.id}`,
          titulo: `Hab. ${numero} · Por vencer`,
          descripcion: `Vence en ${formatElapsedMinutes(diffMinutes)} (${categoria.nombre}).`,
          severidad: 'warning',
          href: '/dashboard/habitaciones',
          timestamp: estadia_activa.fecha_vencimiento_estimada,
        });
        continue;
      }
    }

    if (estado_actual === 'EN_COBRO') {
      notificaciones.push({
        id: `cobro-${hab.id}-${estadia_activa?.id ?? 'sin-estadia'}`,
        titulo: `Hab. ${numero} · Pendiente de cobro`,
        descripcion: `Esperando cierre de estadía (${categoria.nombre}).`,
        severidad: 'warning',
        href: '/dashboard/habitaciones',
        timestamp: nowIso,
      });
    } else if (estado_actual === 'LIMPIEZA') {
      notificaciones.push({
        id: `limpieza-${hab.id}`,
        titulo: `Hab. ${numero} · Requiere limpieza`,
        descripcion: `Categoría ${categoria.nombre} en espera de acondicionamiento.`,
        severidad: 'info',
        href: '/dashboard/limpieza',
        timestamp: nowIso,
      });
    } else if (estado_actual === 'MANTENIMIENTO') {
      notificaciones.push({
        id: `mantenimiento-${hab.id}`,
        titulo: `Hab. ${numero} · En mantenimiento`,
        descripcion: `Fuera de servicio (${categoria.nombre}).`,
        severidad: 'warning',
        href: '/dashboard/habitaciones',
        timestamp: nowIso,
      });
    }
  }

  return notificaciones.sort(
    (a, b) => SEVERIDAD_ORDER[a.severidad] - SEVERIDAD_ORDER[b.severidad]
  );
}
