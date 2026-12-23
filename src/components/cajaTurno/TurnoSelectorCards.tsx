'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import type { TurnoInfo } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface TurnoSelectorCardsProps {
  turnos: TurnoInfo[];
  selectedTurnoId: string;
  onSelectTurno: (id: string) => void;
}

export function TurnoSelectorCards({
  turnos,
  selectedTurnoId,
  onSelectTurno,
}: TurnoSelectorCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {turnos.map((turno) => {
        const isSelected = selectedTurnoId === turno.id;
        const isAbierto = turno.estado === 'ABIERTO';
        const isCerrado = turno.estado === 'CERRADO';

        return (
          <Card
            key={turno.id}
            onClick={() => onSelectTurno(turno.id)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex-row items-center justify-between gap-4 shadow-sm ${
              isAbierto
                ? 'bg-emerald-500/10 border-emerald-500/40 ring-2 ring-emerald-500/20'
                : isSelected
                ? 'bg-primary/5 border-primary ring-1 ring-primary/30'
                : 'bg-card border-border hover:border-foreground/25 ring-0'
            }`}
          >
            {/* Left: Icon + Info */}
            <div className="flex items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                  turno.id === 'MANANA'
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400'
                    : turno.id === 'TARDE'
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                    : 'bg-violet-500/10 border-violet-500/25 text-violet-700 dark:text-violet-400'
                }`}
              >
                {turno.id === 'NOCHE' ? (
                  <Moon className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-card-foreground">
                    {turno.nombre}
                  </h3>
                </div>
                <div className="text-xs font-mono text-muted-foreground mt-0.5">
                  {turno.horario}
                </div>
                <div className="mt-1.5">
                  {isAbierto && (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                    >
                      Abierto
                    </Badge>
                  )}
                  {isCerrado && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold text-muted-foreground border-border"
                    >
                      Cerrado
                    </Badge>
                  )}
                  {turno.estado === 'PENDIENTE' && (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25"
                    >
                      Pendiente
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Responsable */}
            <div className="text-right">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                Responsable
              </span>
              <span className="text-xs font-semibold text-card-foreground mt-0.5 block truncate max-w-[110px]">
                {turno.responsable}
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
