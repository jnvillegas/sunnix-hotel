'use client';

import React from 'react';
import type { HabitacionCardData } from '@/types';
import { User, Clock, MoreVertical, DollarSign } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface RoomPhotoCardProps {
  room: HabitacionCardData;
  isSelected?: boolean;
  onSelect: (room: HabitacionCardData) => void;
  onOpenActions?: (room: HabitacionCardData) => void;
}

// Room cover photos for the 26 real hotel rooms (1-29 excluding 13, 17, 25)
const SUITE_COVERS: Record<string, string> = {
  '1': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=480&q=75',
  '2': 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=480&q=75',
  '3': 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=480&q=75',
  '4': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=480&q=75',
  '5': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=480&q=75',
  '6': 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=480&q=75',
  '7': 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=480&q=75',
  '8': 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=480&q=75',
  '9': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=480&q=75',
  '10': 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=480&q=75',
  '11': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=480&q=75',
  '12': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=480&q=75',
  '14': 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=480&q=75',
  '15': 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=480&q=75',
  '16': 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=480&q=75',
  '18': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=480&q=75',
  '19': 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=480&q=75',
  '20': 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=480&q=75',
  '21': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=480&q=75',
  '22': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=480&q=75',
  '23': 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=480&q=75',
  '24': 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=480&q=75',
  '26': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=480&q=75',
  '27': 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=480&q=75',
  '28': 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=480&q=75',
  '29': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=480&q=75',
};

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=480&q=75';

export function RoomPhotoCard({
  room,
  isSelected = false,
  onSelect,
  onOpenActions,
}: RoomPhotoCardProps) {
  const coverUrl = SUITE_COVERS[room.numero] || DEFAULT_COVER;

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

  const isOcupada = room.estado_actual === 'OCUPADA' || room.estado_actual === 'POR_VENCER';
  const isLimpieza = room.estado_actual === 'LIMPIEZA';

  // Horarios de estadía deterministas
  const formatTime = (iso?: string | null, fallback = '14:30') => {
    if (!iso) return `${fallback} hs`;
    const d = new Date(iso);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m} hs`;
  };

  const horaIngreso = formatTime(room.estadia_activa?.fecha_ingreso, '14:30');
  const horaSalida = formatTime(room.estadia_activa?.fecha_vencimiento_estimada, '17:30');

  const precioStr = isOcupada ? '$ 18.000 (3 horas)' : '$ 8.000 / hora';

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverUrl}
          alt={`Habitación ${room.numero}`}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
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
        {/* Row 1: Room Number & Category */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-bold text-card-foreground tracking-tight leading-none">
              {room.numero}
            </h3>
            <p className="text-[11px] text-muted-foreground font-medium mt-1">
              {room.categoria.nombre}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              onOpenActions?.(room);
            }}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </Button>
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
              Ingreso {horaIngreso} | Salida {horaSalida}
            </span>
          ) : isLimpieza ? (
            <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
              Salida 16:10 (En rotación)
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
              <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{precioStr}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
