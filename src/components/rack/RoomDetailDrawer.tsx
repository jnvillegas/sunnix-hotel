'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import type { HabitacionCardData } from '@/types';
import { getRoomPhotos } from '@/lib/rooms/roomPhotos';
import { formatDuracionMinutos } from '@/lib/tariffs/hotelMatrix';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  X,
  Clock,
  User,
  Coffee,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LogOut,
  Pencil,
  PlusCircle,
} from 'lucide-react';

const WARNING_THRESHOLD_MS = 15 * 60 * 1000;

const TIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatMinutesLabel(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return TIME_FORMATTER.format(d);
}

interface RoomDetailDrawerProps {
  room: HabitacionCardData | null;
  isAdmin?: boolean;
  isFinishingCleaning?: boolean;
  onClose: () => void;
  onCheckIn: (room: HabitacionCardData) => void;
  onCheckOut: (room: HabitacionCardData) => void;
  onRoomService: (room: HabitacionCardData) => void;
  onFinishCleaning?: (
    room: HabitacionCardData,
    observaciones?: string
  ) => void | Promise<void>;
  onEditRoom?: (room: HabitacionCardData) => void;
}

export function RoomDetailDrawer({
  room,
  isAdmin = false,
  isFinishingCleaning = false,
  onClose,
  onCheckIn,
  onCheckOut,
  onRoomService,
  onFinishCleaning,
  onEditRoom,
}: RoomDetailDrawerProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [observaciones, setObservaciones] = useState('');
  const [nowMs, setNowMs] = useState<number | null>(null);

  const photos = room ? getRoomPhotos(room.numero, room.fotos) : [];
  const isOcupada =
    room?.estado_actual === 'OCUPADA' ||
    room?.estado_actual === 'POR_VENCER' ||
    room?.estado_actual === 'EN_COBRO';
  const hasActiveStay = Boolean(isOcupada && room?.estadia_activa);

  useEffect(() => {
    setPhotoIndex(0);
    setObservaciones('');
  }, [room?.id, room?.estado_actual]);

  useEffect(() => {
    if (photos.length > 0 && photoIndex >= photos.length) {
      setPhotoIndex(0);
    }
  }, [photoIndex, photos.length]);

  useEffect(() => {
    if (!hasActiveStay) {
      setNowMs(null);
      return;
    }

    const initialTimer = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);

    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [hasActiveStay, room?.estadia_activa?.id]);

  if (!room) return null;

  const safePhotoIndex = photoIndex < photos.length ? photoIndex : 0;

  const nextPhoto = () => setPhotoIndex((prev) => (prev + 1) % photos.length);
  const prevPhoto = () => setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);

  const isLibre = room.estado_actual === 'LIBRE';
  const isLimpieza = room.estado_actual === 'LIMPIEZA';

  // Badge styles
  const statusStyles: Record<string, { label: string; className: string }> = {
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
      label: 'Limpieza / Ventilación',
      className: 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400',
    },
    MANTENIMIENTO: {
      label: 'Mantenimiento',
      className: 'bg-pink-500/10 border-pink-500/25 text-pink-700 dark:text-pink-400',
    },
  };

  const status = statusStyles[room.estado_actual] || {
    label: room.estado_actual,
    className: 'bg-muted border-border text-muted-foreground',
  };

  const horaIngreso = formatTime(room.estadia_activa?.fecha_ingreso);
  const horaSalidaPrevista = formatTime(room.estadia_activa?.fecha_vencimiento_estimada);

  const ingresoMs = room.estadia_activa?.fecha_ingreso
    ? new Date(room.estadia_activa.fecha_ingreso).getTime()
    : Number.NaN;
  const vencimientoMs = room.estadia_activa?.fecha_vencimiento_estimada
    ? new Date(room.estadia_activa.fecha_vencimiento_estimada).getTime()
    : Number.NaN;

  const hasValidElapsed = nowMs !== null && !Number.isNaN(ingresoMs);
  const hasValidRemaining = nowMs !== null && !Number.isNaN(vencimientoMs);

  const elapsedMs = hasValidElapsed ? Math.max(0, nowMs - ingresoMs) : null;
  const remainingMs = hasValidRemaining ? vencimientoMs - nowMs : null;

  const isOverdue = remainingMs !== null && remainingMs <= 0;
  const isNearExpiry =
    remainingMs !== null && remainingMs > 0 && remainingMs <= WARNING_THRESHOLD_MS;

  const tiempoTranscurridoStr =
    elapsedMs !== null ? formatMinutesLabel(Math.floor(elapsedMs / 60000)) : '--';

  const tiempoRestanteStr = (() => {
    if (remainingMs === null) return '--';
    if (remainingMs <= 0) {
      const overdueMinutes = Math.floor(Math.abs(remainingMs) / 60000);
      return overdueMinutes > 0
        ? `Vencida (+${formatMinutesLabel(overdueMinutes)})`
        : '0 min (Vencida)';
    }
    return formatMinutesLabel(Math.ceil(remainingMs / 60000));
  })();

  const tarifaBaseBloque = room.categoria.tarifa_base_bloque ?? 0;
  const duracionBloqueMin = room.categoria.duracion_bloque_minutos ?? 0;
  const tarifaBaseStr =
    tarifaBaseBloque > 0
      ? duracionBloqueMin > 0
        ? `$ ${tarifaBaseBloque.toLocaleString('es-AR')} / ${formatDuracionMinutos(duracionBloqueMin)}`
        : `$ ${tarifaBaseBloque.toLocaleString('es-AR')}`
      : '—';

  const consumosMonto = room.estadia_activa?.monto_consumos || 0;

  return (
    <Card className="w-full lg:w-96 bg-card text-card-foreground border border-border ring-0 rounded-2xl p-5 shadow-lg flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-bold text-card-foreground tracking-tight">
              Habitación {room.numero}
            </h2>
            <Badge
              variant="outline"
              className={`px-2.5 py-0.5 h-auto text-xs font-semibold ${status.className}`}
            >
              {status.label}
            </Badge>
          </div>
          {room.nombre && (
            <p className="text-xs font-medium text-muted-foreground mt-1 truncate">
              {room.nombre}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isAdmin && onEditRoom && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditRoom(room)}
              className="h-7 px-2.5 rounded-lg text-xs font-semibold gap-1 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>Editar</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Image Carousel */}
      <div className="relative w-full h-44 rounded-xl overflow-hidden bg-muted border border-border">
        <Image
          src={photos[safePhotoIndex]}
          alt={`Habitación ${room.numero}`}
          fill
          sizes="(max-width: 1024px) 100vw, 384px"
          className="object-cover"
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevPhoto}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        {/* Carousel indicators */}
        {photos.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {photos.map((_, i) => (
              <span
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  i === safePhotoIndex ? 'bg-white w-3' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Specs Grid */}
      <div className="grid grid-cols-2 gap-3 text-xs bg-muted/50 border border-border p-3 rounded-xl">
        <div>
          <span className="text-[11px] text-muted-foreground block">Categoría</span>
          <span className="font-semibold text-card-foreground">{room.categoria.nombre}</span>
        </div>
        <div className="text-right">
          <span className="text-[11px] text-muted-foreground block">Tarifa Base</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {tarifaBaseStr}
          </span>
        </div>
      </div>

      {/* Stay Details if Occupied */}
      {isOcupada && (
        <div className="space-y-2 text-xs pt-1">
          <Separator className="mb-3" />
          <div className="flex items-center justify-between text-foreground">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <User className="w-3.5 h-3.5 text-primary" /> Huéspedes:
            </span>
            <span className="font-medium text-card-foreground">Pareja</span>
          </div>

          <div className="flex items-center justify-between text-foreground">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-primary" /> Ingreso:
            </span>
            <span className="font-mono text-card-foreground">{horaIngreso} hs</span>
          </div>

          <div className="flex items-center justify-between text-foreground">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Salida prevista:
            </span>
            <span className="font-mono text-card-foreground">{horaSalidaPrevista} hs</span>
          </div>

          <div
            className={`flex items-center justify-between ${
              isOverdue
                ? 'py-1 px-2 rounded-lg bg-red-500/10 border border-red-500/25'
                : 'text-foreground'
            }`}
          >
            <span
              className={
                isOverdue
                  ? 'text-red-700 dark:text-red-400 font-medium'
                  : 'text-muted-foreground'
              }
            >
              Tiempo transcurrido:
            </span>
            <span
              className={`font-mono ${
                isOverdue
                  ? 'font-bold text-red-700 dark:text-red-400'
                  : 'font-semibold text-card-foreground'
              }`}
            >
              {tiempoTranscurridoStr}
            </span>
          </div>

          <div
            className={`flex items-center justify-between ${
              isOverdue
                ? 'py-1 px-2 rounded-lg bg-red-500/10 border border-red-500/25'
                : isNearExpiry
                  ? 'py-1 px-2 rounded-lg bg-amber-500/10 border border-amber-500/25'
                  : 'text-foreground'
            }`}
          >
            <span
              className={
                isOverdue
                  ? 'text-red-700 dark:text-red-400 font-medium'
                  : isNearExpiry
                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                    : 'text-muted-foreground'
              }
            >
              Tiempo restante:
            </span>
            <span
              className={`font-mono ${
                isOverdue
                  ? 'font-bold text-red-700 dark:text-red-400'
                  : isNearExpiry
                    ? 'font-bold text-amber-700 dark:text-amber-400'
                    : 'text-card-foreground'
              }`}
            >
              {tiempoRestanteStr}
            </span>
          </div>

          <div className="flex items-center justify-between text-foreground pt-1">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Coffee className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" /> Consumos Bar:
            </span>
            <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
              ${consumosMonto.toLocaleString('es-AR')}
            </span>
          </div>
        </div>
      )}

      {/* Observations */}
      <div>
        <label className="text-[11px] font-medium text-muted-foreground block mb-1">
          Observaciones
        </label>
        <textarea
          rows={2}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          placeholder="Sin observaciones registradas..."
          className="w-full bg-background border border-input rounded-lg p-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring transition-colors resize-none"
        />
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-2 border-t border-border">
        {isLibre && (
          <Button
            type="button"
            onClick={() => onCheckIn(room)}
            className="w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wide shadow-sm cursor-pointer gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Registrar Estadía (Check-in)</span>
          </Button>
        )}

        {isOcupada && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => onRoomService(room)}
              className="h-10 rounded-xl font-semibold text-xs border border-border cursor-pointer gap-1.5"
            >
              <Coffee className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Cargar Bar</span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              onClick={() => onCheckOut(room)}
              className="h-10 rounded-xl font-semibold text-xs border border-destructive/30 cursor-pointer gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Finalizar y cerrar</span>
            </Button>
          </div>
        )}

        {isLimpieza && onFinishCleaning && (
          <Button
            type="button"
            disabled={isFinishingCleaning}
            onClick={() => onFinishCleaning(room, observaciones)}
            className="w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wide bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm cursor-pointer gap-2"
          >
            {isFinishingCleaning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Finalizando...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Marcar como finalizada (Liberar)</span>
              </>
            )}
          </Button>
        )}

        {isAdmin && onEditRoom && (
          <Button
            type="button"
            variant="outline"
            onClick={() => onEditRoom(room)}
            className="w-full h-9 rounded-xl font-semibold text-xs cursor-pointer gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Editar habitación (nombre, categoría y fotos)</span>
          </Button>
        )}
      </div>
    </Card>
  );
}
