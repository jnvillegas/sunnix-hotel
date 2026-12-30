'use client';

import Image from 'next/image';
import type { HabitacionCardData } from '@/types';
import { getRoomCoverPhoto } from '@/lib/rooms/roomPhotos';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Car, Clock, LogOut, Pencil, PlusCircle } from 'lucide-react';

interface RoomListTableProps {
  rooms: HabitacionCardData[];
  selectedRoomId?: string | null;
  onSelect: (room: HabitacionCardData) => void;
  onOpenActions?: (room: HabitacionCardData) => void;
  onEditRoom?: (room: HabitacionCardData) => void;
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  LIBRE: {
    label: 'Disponible',
    className:
      'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
  },
  OCUPADA: {
    label: 'Ocupada',
    className: 'bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400',
  },
  POR_VENCER: {
    label: 'Por Vencer',
    className: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
  },
  EN_COBRO: {
    label: 'En Cobro',
    className:
      'bg-purple-500/10 border-purple-500/25 text-purple-700 dark:text-purple-400',
  },
  LIMPIEZA: {
    label: 'Limpieza',
    className: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
  },
  MANTENIMIENTO: {
    label: 'Mantenimiento',
    className: 'bg-muted border-border text-muted-foreground',
  },
  BLOQUEADA: {
    label: 'Bloqueada',
    className: 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-400',
  },
};

function formatTime(iso?: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function RoomListTable({
  rooms,
  selectedRoomId,
  onSelect,
  onOpenActions,
  onEditRoom,
}: RoomListTableProps) {
  return (
    <Card className="rounded-2xl bg-card text-card-foreground border border-border ring-0 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="py-3 px-4 font-semibold">Habitación</th>
              <th className="py-3 px-3 font-semibold">Categoría</th>
              <th className="py-3 px-3 font-semibold">Estado</th>
              <th className="py-3 px-3 font-semibold">Estadía / Detalle</th>
              <th className="py-3 px-4 font-semibold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {rooms.map((room) => {
              const isSelected = selectedRoomId === room.id;
              const coverUrl = getRoomCoverPhoto(room.numero, room.fotos);
              const badge = STATUS_BADGES[room.estado_actual] || {
                label: room.estado_actual,
                className: 'bg-muted border-border text-muted-foreground',
              };
              const isOccupied =
                room.estado_actual === 'OCUPADA' ||
                room.estado_actual === 'POR_VENCER' ||
                room.estado_actual === 'EN_COBRO';
              const isLibre = room.estado_actual === 'LIBRE';
              const isLimpieza = room.estado_actual === 'LIMPIEZA';

              return (
                <tr
                  key={room.id}
                  onClick={() => onSelect(room)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-primary/10 hover:bg-primary/15'
                      : 'hover:bg-muted/40'
                  }`}
                >
                  {/* Thumbnail + Number + Optional Name */}
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                        <Image
                          src={coverUrl}
                          alt={`Habitación ${room.numero}`}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-card-foreground leading-tight">
                          Hab. {room.numero}
                        </div>
                        {room.nombre && (
                          <div className="text-[11px] text-muted-foreground truncate max-w-[180px]">
                            {room.nombre}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <Badge
                      variant="secondary"
                      className="text-[11px] font-medium px-2 py-0.5 h-auto"
                    >
                      {room.categoria.nombre}
                    </Badge>
                  </td>

                  {/* Status */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <Badge
                      variant="outline"
                      className={`text-[11px] font-semibold px-2.5 py-0.5 h-auto ${badge.className}`}
                    >
                      {badge.label}
                    </Badge>
                  </td>

                  {/* Stay Summary */}
                  <td className="py-2.5 px-3">
                    {isOccupied && room.estadia_activa ? (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-foreground">
                          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                          Ingreso {formatTime(room.estadia_activa.fecha_ingreso)} hs | Salida{' '}
                          {formatTime(room.estadia_activa.fecha_vencimiento_estimada)} hs
                        </span>
                        {room.estadia_activa.patente_vehiculo && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px] font-semibold text-foreground uppercase">
                            <Car className="w-3 h-3 text-muted-foreground" />
                            {room.estadia_activa.patente_vehiculo}
                          </span>
                        )}
                      </div>
                    ) : isLimpieza ? (
                      <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                        En rotación de limpieza
                      </span>
                    ) : isLibre ? (
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        Lista para despachar
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        Fuera de servicio
                      </span>
                    )}
                  </td>

                  {/* Quick Actions */}
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div
                      className="inline-flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isLibre && onOpenActions && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onOpenActions(room)}
                          className="h-7 px-2.5 rounded-lg text-[11px] font-semibold gap-1 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Check-In</span>
                        </Button>
                      )}
                      {isOccupied && onOpenActions && (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => onOpenActions(room)}
                          className="h-7 px-2.5 rounded-lg text-[11px] font-semibold gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Check-Out</span>
                        </Button>
                      )}
                      {onEditRoom && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onEditRoom(room)}
                          title="Editar habitación"
                          className="h-7 px-2 rounded-lg text-[11px] font-medium gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span className="hidden sm:inline">Editar</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
