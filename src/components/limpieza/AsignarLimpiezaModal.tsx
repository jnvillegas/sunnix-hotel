'use client';

import React, { useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { HabitacionLimpiezaCardData, PersonalMucamaItem } from '@/types';

interface AsignarLimpiezaModalProps {
  isOpen: boolean;
  onClose: () => void;
  habitaciones: HabitacionLimpiezaCardData[];
  personalMucamas: PersonalMucamaItem[];
  preSelectedHabitacionId?: string;
  onConfirmAsignacion: (data: {
    habitacionId: string;
    personalId: string;
    tiempoEstimadoMinutos: number;
    observaciones: string;
  }) => Promise<void>;
  isReasignar?: boolean;
}

export function AsignarLimpiezaModal({
  isOpen,
  onClose,
  habitaciones,
  personalMucamas,
  preSelectedHabitacionId,
  onConfirmAsignacion,
  isReasignar = false,
}: AsignarLimpiezaModalProps) {
  const [habitacionId, setHabitacionId] = useState(
    preSelectedHabitacionId || habitaciones[0]?.id || ''
  );
  const [personalId, setPersonalId] = useState(personalMucamas[0]?.id || '');
  const [tiempoMinutos, setTiempoMinutos] = useState(20);
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onConfirmAsignacion({
        habitacionId,
        personalId,
        tiempoEstimadoMinutos: tiempoMinutos,
        observaciones,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto bg-card text-card-foreground border border-border ring-0 rounded-2xl p-0 gap-0 shadow-2xl">
        {/* Header */}
        <DialogHeader className="p-5 border-b border-border flex-row items-center gap-2.5 pr-10">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <DialogTitle className="text-base font-bold text-foreground tracking-tight">
              {isReasignar ? 'Reasignar personal de limpieza' : 'Asignar nueva limpieza'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Seleccioná la habitación y la mucama responsable.
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Habitación selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Habitación
            </label>
            <select
              value={habitacionId}
              onChange={(e) => setHabitacionId(e.target.value)}
              className="w-full bg-background border border-input rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              {habitaciones.map((h) => (
                <option key={h.id} value={h.id}>
                  Habitación {h.numero} ({h.categoria}) - {h.estado}
                </option>
              ))}
            </select>
          </div>

          {/* Personal Mucama */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Personal asignado
            </label>
            <select
              value={personalId}
              onChange={(e) => setPersonalId(e.target.value)}
              className="w-full bg-background border border-input rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              {personalMucamas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.puesto}) - {p.habitacionesAsignadas} asignadas
                </option>
              ))}
            </select>
          </div>

          {/* Tiempo estimado */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Tiempo estimado (minutos)
            </label>
            <div className="flex items-center gap-2">
              {[15, 20, 25, 30].map((mins) => (
                <Button
                  key={mins}
                  type="button"
                  variant={tiempoMinutos === mins ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTiempoMinutos(mins)}
                  className={`flex-1 h-auto py-1.5 rounded-xl text-xs font-mono font-medium cursor-pointer ${
                    tiempoMinutos === mins
                      ? 'shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {mins} min
                </Button>
              ))}
            </div>
          </div>

          {/* Observaciones */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Instrucciones / Observaciones especiales
            </label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              rows={2}
              placeholder="Ej: Reponer toallones extra, revisar frigobar..."
              className="w-full bg-background border border-input rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 resize-none transition-colors"
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="px-4 py-2 h-auto rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-auto gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Guardando...' : 'Confirmar asignación'}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
