'use client';

import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  CheckCircle,
  AlertTriangle,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { HabitacionLimpiezaCardData } from '@/types';

interface LimpiezaDrawerProps {
  habitacion: HabitacionLimpiezaCardData | null;
  onClose: () => void;
  onMarcarFinalizada: (habitacionId: string, observaciones?: string) => Promise<void>;
  onOpenReasignarModal: (hab: HabitacionLimpiezaCardData) => void;
  isSubmitting?: boolean;
}

export function LimpiezaDrawer({
  habitacion,
  onClose,
  onMarcarFinalizada,
  onOpenReasignarModal,
  isSubmitting = false,
}: LimpiezaDrawerProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [observaciones, setObservaciones] = useState(habitacion?.observaciones || '');

  if (!habitacion) return null;

  // Lista de fotos para el carrusel
  const photos = [
    habitacion.fotoUrl,
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=800&q=80',
  ];

  const handleNextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const isEnLimpieza = habitacion.estado === 'LIMPIEZA';
  const tiempoEstimado = habitacion.tiempoEstimadoMinutos || 20;
  const tiempoTranscurrido = habitacion.tiempoTranscurridoMinutos || 12;
  const tiempoRestante = Math.max(0, tiempoEstimado - tiempoTranscurrido);

  const statusBadgeClass = isEnLimpieza
    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
    : habitacion.estado === 'DISPONIBLE'
    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
    : habitacion.estado === 'MANTENIMIENTO'
    ? 'bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/25'
    : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25';

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card text-card-foreground border-l border-border shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-5 border-b border-border flex items-center justify-between sticky top-0 bg-card/95 backdrop-blur-md z-10">
        <div className="flex items-center gap-2.5">
          <h3 className="text-base font-extrabold text-foreground tracking-tight">
            Habitación {habitacion.numero} - {habitacion.categoria}
          </h3>
          <Badge variant="outline" className={`h-auto px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}>
            {isEnLimpieza ? 'En limpieza' : habitacion.estado}
          </Badge>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          className="rounded-xl text-muted-foreground hover:text-foreground"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Content */}
      <div className="p-5 space-y-5 flex-1">
        {/* Photo Carousel */}
        <div className="relative rounded-2xl overflow-hidden h-48 bg-muted group">
          <div
            className="absolute inset-0 bg-cover bg-center transition-all duration-300"
            style={{ backgroundImage: `url('${photos[currentPhotoIndex]}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

          {/* Navigation Arrows */}
          <button
            type="button"
            onClick={handlePrevPhoto}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all opacity-80 group-hover:opacity-100 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextPhoto}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all opacity-80 group-hover:opacity-100 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Carousel Dots */}
          <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1.5 pointer-events-none">
            {photos.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentPhotoIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Categoría y Tarifa */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-muted/50 border border-border">
          <div>
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
              Categoría
            </span>
            <span className="text-sm font-bold text-foreground mt-0.5 block">
              {habitacion.categoria}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
              Tarifa
            </span>
            <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {habitacion.tarifaStr}
            </span>
          </div>
        </div>

        {/* Timeline Details */}
        <div className="space-y-2.5 text-xs">
          {/* Salida del huésped */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <User className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Salida del huésped</span>
            </span>
            <span className="font-mono font-medium text-foreground">
              {habitacion.salidaHuesped || '11:40'}
            </span>
          </div>
          <Separator />

          {/* Inicio de limpieza */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Inicio de limpieza</span>
            </span>
            <span className="font-mono font-medium text-foreground">
              {habitacion.inicioLimpieza || '11:47'}
            </span>
          </div>
          <Separator />

          {/* Tiempo estimado */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Tiempo estimado</span>
            </span>
            <span className="font-mono font-medium text-foreground">
              {tiempoEstimado} min
            </span>
          </div>
          <Separator />

          {/* Tiempo transcurrido */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>Tiempo transcurrido</span>
            </span>
            <span className="font-mono font-bold text-red-600 dark:text-red-400">
              {tiempoTranscurrido} min
            </span>
          </div>
          <Separator />

          {/* Tiempo restante */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Tiempo restante</span>
            </span>
            <span className="font-mono font-medium text-foreground">
              {tiempoRestante} min
            </span>
          </div>
          <Separator />

          {/* Personal asignado */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Personal asignado</span>
            </span>
            <span className="font-medium text-foreground">
              {habitacion.personalNombre || 'María López'}
            </span>
          </div>
          <Separator />

          {/* Estado */}
          <div className="flex items-center justify-between py-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Estado</span>
            </span>
            <Badge variant="outline" className={`h-auto px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass}`}>
              {isEnLimpieza ? 'En proceso' : habitacion.estado}
            </Badge>
          </div>
        </div>

        {/* Observaciones */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Observaciones
          </label>
          <textarea
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            rows={3}
            placeholder="Anotar detalles de reposición o requerimientos..."
            className="w-full bg-background border border-input rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 transition-colors resize-none"
          />
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="p-5 border-t border-border bg-card/95 backdrop-blur-md flex items-center gap-3">
        <Button
          type="button"
          disabled={isSubmitting}
          onClick={() => onMarcarFinalizada(habitacion.id, observaciones)}
          className="flex-1 h-auto gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm shadow-sm cursor-pointer"
        >
          <CheckCircle className="w-4 h-4" />
          <span>{isSubmitting ? 'Finalizando...' : 'Marcar como finalizada'}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenReasignarModal(habitacion)}
          className="h-auto gap-2 px-4 py-3 rounded-xl border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-semibold text-xs sm:text-sm cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span>Reasignar</span>
        </Button>
      </div>
    </div>
  );
}
