'use client';

import { useState } from 'react';
import type { RackKPIs } from '@/types';
import { alertSound } from '@/lib/audio/alertSound';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';

interface RackKPIBarProps {
  kpis: RackKPIs;
  activeFilter?: string;
  onFilterChange?: (filter: string) => void;
}

export function RackKPIBar({ kpis, activeFilter = 'TODOS', onFilterChange }: RackKPIBarProps) {
  const [muted, setMuted] = useState<boolean>(alertSound.getMuted());

  const toggleSound = () => {
    const next = !muted;
    alertSound.setMuted(next);
    setMuted(next);
  };

  return (
    <Card className="bg-card text-card-foreground border border-border ring-0 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      {/* Counters Grid */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Total */}
        <button
          type="button"
          onClick={() => onFilterChange?.('TODOS')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
            activeFilter === 'TODOS'
              ? 'bg-secondary border-foreground/30 text-foreground'
              : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          <BedDouble className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Total:</span>
          <span className="font-bold text-foreground">{kpis.total}</span>
        </button>

        {/* Libres */}
        <button
          type="button"
          onClick={() => onFilterChange?.('LIBRE')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
            activeFilter === 'LIBRE'
              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
              : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400 hover:border-emerald-500/60'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Libres:</span>
          <span className="font-bold">{kpis.libres}</span>
        </button>

        {/* Ocupadas */}
        <button
          type="button"
          onClick={() => onFilterChange?.('OCUPADA')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
            activeFilter === 'OCUPADA'
              ? 'bg-red-500/15 border-red-500 text-red-700 dark:text-red-300'
              : 'bg-red-500/10 border-red-500/25 text-red-700 dark:text-red-400 hover:border-red-500/60'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Ocupadas:</span>
          <span className="font-bold">{kpis.ocupadas}</span>
        </button>

        {/* Por Vencer */}
        {kpis.por_vencer > 0 && (
          <button
            type="button"
            onClick={() => onFilterChange?.('POR_VENCER')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer animate-pulse ${
              activeFilter === 'POR_VENCER'
                ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-200'
                : 'bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Por Vencer:</span>
            <span className="font-bold">{kpis.por_vencer}</span>
          </button>
        )}

        {/* Limpieza */}
        <button
          type="button"
          onClick={() => onFilterChange?.('LIMPIEZA')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
            activeFilter === 'LIMPIEZA'
              ? 'bg-cyan-500/15 border-cyan-500 text-cyan-800 dark:text-cyan-200'
              : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-700 dark:text-cyan-300 hover:border-cyan-500/60'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Limpieza / Ventilación:</span>
          <span className="font-bold">{kpis.limpieza}</span>
        </button>

        {/* Mantenimiento */}
        {kpis.mantenimiento > 0 && (
          <button
            type="button"
            onClick={() => onFilterChange?.('MANTENIMIENTO')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
              activeFilter === 'MANTENIMIENTO'
                ? 'bg-secondary border-foreground/30 text-foreground'
                : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Mantenim.:</span>
            <span className="font-bold">{kpis.mantenimiento}</span>
          </button>
        )}
      </div>

      {/* Right: Occupancy Rate and Sound Toggle */}
      <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
        {/* Occupancy bar */}
        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block leading-none">
              Ocupación
            </span>
            <span className="text-sm font-bold font-mono text-foreground leading-tight">
              {kpis.porcentaje_ocupacion}%
            </span>
          </div>
          <div className="w-20 sm:w-24 h-2 bg-muted rounded-full overflow-hidden border border-border">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500 transition-all duration-500"
              style={{ width: `${kpis.porcentaje_ocupacion}%` }}
            />
          </div>
        </div>

        {/* Sound toggle */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleSound}
          title={muted ? 'Activar alertas de sonido' : 'Silenciar alertas'}
          className={`cursor-pointer ${
            muted
              ? 'text-muted-foreground hover:text-foreground'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </Button>
      </div>
    </Card>
  );
}
