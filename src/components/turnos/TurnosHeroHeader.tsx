'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TurnosHeroHeaderProps {
  onOpenNuevaReserva: () => void;
}

export function TurnosHeroHeader({ onOpenNuevaReserva }: TurnosHeroHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Turnos y reservas
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Gestión y planificación de reservas anticipadas, turnos y pernoctes en tiempo real.
        </p>
      </div>

      <Button
        type="button"
        size="lg"
        onClick={onOpenNuevaReserva}
        className="h-10 px-5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm cursor-pointer self-start sm:self-auto"
      >
        <Plus className="w-4 h-4" />
        <span>Nueva reserva</span>
      </Button>
    </div>
  );
}
