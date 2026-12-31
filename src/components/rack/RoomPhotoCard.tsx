'use client';

import React from 'react';
import Image from 'next/image';
import type { HabitacionCardData } from '@/types';
import { getRoomCoverPhoto } from '@/lib/rooms/roomPhotos';
import { formatDuracionMinutos } from '@/lib/tariffs/hotelMatrix';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { User, Clock, MoreVertical, DollarSign, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const TIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

interface RoomPhotoCardProps {
  room: HabitacionCardData;
  isSelected?: boolean;
  onSelect: (room: HabitacionCardData) => void;
  onOpenActions?: (room: HabitacionCardData) => void;
  onEditRoom?: (room: HabitacionCardData) => void;
}

export function RoomPhotoCard({
  room,
  isSelected = false,
  onSelect,
  onOpenActions,
  onEditRoom,
}: RoomPhotoCardProps) {
  const coverUrl = getRoomCoverPhoto(room.numero, room.fotos);

  // Estado y Badges (sobre foto con fondo translúcido legible en Light y Dark)
  const statusBadges: Record<string, { label: string; className: string }> = {
    LIBRE: {
      label: 'Disponible',
      className:
        'bg-background/85 dark:bg-zinc-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    },
    OCUPADA: {
      label: 'Ocupada',
      className:
        'bg-background/85 dark:bg-zinc-950/80 text-blue-700 dark:text-cyan-300 border-blue-500/40',
    },
    POR_VENCER: {
      label: 'Por Vencer',
      className:
        'bg-background/85 dark:bg-zinc-950/80 text-amber-700 dark:text-amber-300 border-amber-500/40',
    },
    EN_COBRO: {
      label: 'En Cobro',
      className:
        'bg-background/85 dark:bg-zinc-950/80 text-purple-700 dark:text-purple-300 border-purple-500/40',
    },
    LIMPIEZA: {
      label: 'Limpieza / Ventilación',
      className:
        'bg-background/85 dark:bg-zinc-950/80 text-amber-700 dark:text-amber-300 border-amber-500/40',
    },
    MANTENIMIENTO: {
      label: 'Mantenimiento',
      className:
        'bg-background/85 dark:bg-zinc-950/80 text-muted-foreground border-border',
    },
  };

  const badge = statusBadges[room.estado_actual] || {
    label: room.estado_actual,
    className: 'bg-background/85 dark:bg-zinc-950/80 text-foreground border-border',
  };

  const isOcupada =
    room.estado_actual === 'OCUPADA' ||
    room.estado_actual === 'POR_VENCER' ||
    room.estado_actual === 'EN_COBRO';
  const isLimpieza = room.estado_actual === 'LIMPIEZA';

  const formatTime = (iso?: string | null): string | null => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return TIME_FORMATTER.format(d);
  };

  const horaIngreso = formatTime(room.estadia_activa?.fecha_ingreso) ?? '--:--';
  const horaSalida = formatTime(room.estadia_activa?.fecha_vencimiento_estimada) ?? '--:--';
  const horaInicioRotacion = formatTime(room.updated_at);

  const tarifaBaseBloque = room.categoria.tarifa_base_bloque ?? 0;
  const duracionBloqueMin = room.categoria.duracion_bloque_minutos ?? 0;
  const tarifaBaseDisplay =
    tarifaBaseBloque > 0
      ? duracionBloqueMin > 0
        ? `${tarifaBaseBloque.toLocaleString('es-AR')} / ${formatDuracionMinutos(duracionBloqueMin)}`
        : tarifaBaseBloque.toLocaleString('es-AR')
      : null;

  const precioDisplay = (() => {
    if (isOcupada && room.estadia_activa) {
      const montoTiempo = room.estadia_activa.monto_tiempo ?? 0;
      if (montoTiempo > 0) {
        if (room.estadia_activa.es_pernocte) {
          return `${montoTiempo.toLocaleString('es-AR')} (Pernocte)`;
        }
        let duracionMin = room.estadia_activa.duracion_minutos ?? 0;
        if (
          duracionMin <= 0 &&
          room.estadia_activa.fecha_ingreso &&
          room.estadia_activa.fecha_vencimiento_estimada
        ) {
          const diffMin = Math.round(
            (new Date(room.estadia_activa.fecha_vencimiento_estimada).getTime() -
              new Date(room.estadia_activa.fecha_ingreso).getTime()) /
              60000
          );
          if (Number.isFinite(diffMin) && diffMin > 0) {
            duracionMin = diffMin;
          }
        }
        return duracionMin > 0
          ? `${montoTiempo.toLocaleString('es-AR')} (${formatDuracionMinutos(duracionMin)})`
          : montoTiempo.toLocaleString('es-AR');
      }
    }
    return tarifaBaseDisplay;
  })();

  return (
    <div
      onClick={() => onSelect(room)}
      className={`group relative rounded-2xl overflow-hidden bg-card text-card-foreground border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md flex flex-col ${
        isSelected
          ? 'border-primary ring-2 ring-primary/30 shadow-md'
          : 'border-border hover:border-foreground/25'
      }`}
    >
      {/* Photo Container */}
      <div className="relative w-full h-36 sm:h-40 overflow-hidden bg-muted">
        <Image
          src={coverUrl}
          alt={`Habitación ${room.numero}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Gradient Overlay for Photo Depth & Badge Legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />

        {/* Floating Status Badge (Top Right) */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <Badge
            variant="outline"
            className={`px-2.5 py-0.5 h-auto text-[11px] font-semibold backdrop-blur-md shadow-sm ${badge.className}`}
          >
            {badge.label}
          </Badge>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
        {/* Row 1: Room Number, Optional Name & Category */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-card-foreground tracking-tight leading-none">
              {room.numero}
            </h3>
            {room.nombre && (
              <p className="text-xs font-medium text-card-foreground/85 truncate mt-1">
                {room.nombre}
              </p>
            )}
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
              {room.categoria.nombre}
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {onEditRoom && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Editar habitación"
                aria-label={`Editar habitación ${room.numero}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onEditRoom(room);
                }}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Acciones rápidas"
              aria-label={`Acciones rápidas habitación ${room.numero}`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenActions?.(room);
              }}
              className="text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Row 2: Occupants */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <User className="w-3.5 h-3.5 text-muted-foreground" />
          <span>{isOcupada ? 'Pareja' : '-'}</span>
        </div>

        {/* Row 3: Timers */}
        <div className="flex items-center gap-1.5 text-xs text-foreground">
          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
          {isOcupada ? (
            <span className="font-mono text-[11px]">
              Ingreso {horaIngreso} hs | Salida {horaSalida} hs
            </span>
          ) : isLimpieza ? (
            <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
              {horaInicioRotacion
                ? `Desde ${horaInicioRotacion} hs (En rotación)`
                : 'En rotación'}
            </span>
          ) : (
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
              Lista para despachar
            </span>
          )}
        </div>

        {/* Row 4: Price Tag */}
        <div className="pt-2 space-y-2">
          <Separator />
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1 font-mono font-semibold text-card-foreground">
              {precioDisplay ? (
                <>
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{precioDisplay}</span>
                </>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
