'use client';

import { useEffect, useState } from 'react';
import type { HabitacionCardData } from '@/types';
import { RoomCard } from './RoomCard';
import { Search } from 'lucide-react';

interface RoomGridProps {
  rooms: HabitacionCardData[];
  filter: string;
  searchQuery: string;
  nowMs?: number;
  warningMinutes?: number;
  onSelectRoom?: (room: HabitacionCardData) => void;
  onWarningAlert?: (room: HabitacionCardData) => void;
  onRoomService?: (room: HabitacionCardData) => void;
}

export function RoomGrid({
  rooms,
  filter,
  searchQuery,
  nowMs,
  warningMinutes,
  onSelectRoom,
  onWarningAlert,
  onRoomService,
}: RoomGridProps) {
  const hasActiveStay = rooms.some((room) => room.estadia_activa !== null);
  const shouldTickLocally = nowMs === undefined && hasActiveStay;
  const [localNowMs, setLocalNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!shouldTickLocally) return;

    const initialTimer = setTimeout(() => {
      setLocalNowMs(Date.now());
    }, 0);

    const interval = setInterval(() => {
      setLocalNowMs(Date.now());
    }, 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [shouldTickLocally]);

  const sharedNowMs: number | null = nowMs ?? (hasActiveStay ? localNowMs : null);
  const filteredRooms = rooms.filter((room) => {
    // Filtro por estado
    if (filter !== 'TODOS') {
      if (filter === 'MANTENIMIENTO') {
        if (room.estado_actual !== 'MANTENIMIENTO' && room.estado_actual !== 'BLOQUEADA') {
          return false;
        }
      } else if (room.estado_actual !== filter) {
        return false;
      }
    }

    // Filtro por texto de búsqueda (número o categoría)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchNum = room.numero.toLowerCase().includes(q);
      const matchCat = room.categoria.nombre.toLowerCase().includes(q);
      const matchPat = room.estadia_activa?.patente_vehiculo?.toLowerCase().includes(q);
      return matchNum || matchCat || matchPat;
    }

    return true;
  });

  if (filteredRooms.length === 0) {
    return (
      <div className="p-12 rounded-xl bg-card border border-border text-center flex flex-col items-center justify-center">
        <Search className="w-8 h-8 text-muted-foreground mb-2" />
        <p className="text-sm font-mono text-foreground">
          No se encontraron habitaciones con el criterio seleccionado.
        </p>
        <span className="text-xs text-muted-foreground mt-1">
          Intente restablecer los filtros o la búsqueda.
        </span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
      {filteredRooms.map((room) => (
        <RoomCard
          key={room.id}
          room={room}
          nowMs={sharedNowMs}
          warningMinutes={warningMinutes}
          onSelect={onSelectRoom}
          onWarningAlert={onWarningAlert}
          onRoomService={onRoomService}
        />
      ))}
    </div>
  );
}
