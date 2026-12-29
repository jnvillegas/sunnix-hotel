'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { HabitacionCardData } from '@/types';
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
  LogOut,
  Pencil,
  PlusCircle,
} from 'lucide-react';

interface RoomDetailDrawerProps {
  room: HabitacionCardData | null;
  isAdmin?: boolean;
  onClose: () => void;
  onCheckIn: (room: HabitacionCardData) => void;
  onCheckOut: (room: HabitacionCardData) => void;
  onRoomService: (room: HabitacionCardData) => void;
  onFinishCleaning?: (room: HabitacionCardData) => void;
  onEditRoom?: (room: HabitacionCardData) => void;
}

// Room photo gallery for the 26 real hotel rooms (1-29 excluding 13, 17, 25)
const SUITE_PHOTOS: Record<string, string[]> = {
  '1': [
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
  ],
  '2': [
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=75',
  ],
  '3': [
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
  ],
  '4': [
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=75',
  ],
  '5': [
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
  ],
  '6': [
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=640&q=75',
  ],
  '7': [
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
  ],
  '8': [
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
  ],
  '9': [
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=640&q=75',
  ],
  '10': [
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
  ],
  '11': [
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=75',
  ],
  '12': [
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
  ],
  '14': [
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
  ],
  '15': [
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
  ],
  '16': [
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
  ],
  '18': [
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
  ],
  '19': [
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=75',
  ],
  '20': [
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
  ],
  '21': [
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
  ],
  '22': [
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=75',
  ],
  '23': [
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
  ],
  '24': [
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=640&q=75',
  ],
  '26': [
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=640&q=75',
  ],
  '27': [
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
  ],
  '28': [
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
  ],
  '29': [
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75',
  ],
};

const DEFAULT_PHOTOS = [
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75',
];

export function RoomDetailDrawer({
  room,
  isAdmin = false,
  onClose,
  onCheckIn,
  onCheckOut,
  onRoomService,
  onFinishCleaning,
  onEditRoom,
}: RoomDetailDrawerProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [observaciones, setObservaciones] = useState('');

  if (!room) return null;

  const photos = SUITE_PHOTOS[room.numero] || DEFAULT_PHOTOS;

  const nextPhoto = () => setPhotoIndex((prev) => (prev + 1) % photos.length);
  const prevPhoto = () => setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);

  const isOcupada = room.estado_actual === 'OCUPADA' || room.estado_actual === 'POR_VENCER';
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

  // Cálculos de horarios si está ocupada
  const formatTime = (iso?: string | null, fallback = '14:30') => {
    if (!iso) return fallback;
    const d = new Date(iso);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  };

  const horaIngreso = formatTime(room.estadia_activa?.fecha_ingreso, '14:30');
  const horaSalidaPrevista = formatTime(room.estadia_activa?.fecha_vencimiento_estimada, '17:30');

  const consumosMonto = room.estadia_activa?.monto_consumos || 0;

  return (
    <Card className="w-full lg:w-96 bg-card text-card-foreground border border-border ring-0 rounded-2xl p-5 shadow-lg flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div className="flex items-center gap-2">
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

      {/* Image Carousel */}
      <div className="relative w-full h-44 rounded-xl overflow-hidden bg-muted border border-border">
        <Image
          src={photos[photoIndex]}
          alt={`Suite ${room.numero}`}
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
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          {photos.map((_, i) => (
            <span
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-all ${
                i === photoIndex ? 'bg-white w-3' : 'bg-white/50'
              }`}
            />
          ))}
        </div>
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
            $ 6.000 / hora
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

          <div className="flex items-center justify-between py-1 px-2 rounded-lg bg-red-500/10 border border-red-500/25">
            <span className="text-red-700 dark:text-red-400 font-medium">
              Tiempo transcurrido:
            </span>
            <span className="font-mono font-bold text-red-700 dark:text-red-400">
              2 h 15 min
            </span>
          </div>

          <div className="flex items-center justify-between text-foreground">
            <span className="text-muted-foreground">Tiempo restante:</span>
            <span className="font-mono text-card-foreground">1 h 15 min</span>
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
            onClick={() => onFinishCleaning(room)}
            className="w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wide bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm cursor-pointer gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Marcar como finalizada (Liberar)</span>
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
            <span>Editar / Eliminar habitación</span>
          </Button>
        )}
      </div>
    </Card>
  );
}
