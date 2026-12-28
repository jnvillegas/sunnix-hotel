'use client';

import React from 'react';
import { Search, Calendar, Download, Loader2 } from 'lucide-react';
import type { ReporteFiltroInput } from '@/types';
import { WORK_SHIFTS, formatShiftOptionLabel } from '@/lib/shifts/workShifts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type TurnoFiltroValue = NonNullable<ReporteFiltroInput['turno']>;

interface ReportsHeroBannerProps {
  fechaDesde: string;
  fechaHasta: string;
  onFechaDesdeChange: (val: string) => void;
  onFechaHastaChange: (val: string) => void;
  isLoading?: boolean;
  onExport: () => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  turnoFiltro: TurnoFiltroValue;
  onTurnoChange: (val: TurnoFiltroValue) => void;
}

export function ReportsHeroBanner({
  fechaDesde,
  fechaHasta,
  onFechaDesdeChange,
  onFechaHastaChange,
  isLoading = false,
  onExport,
  searchQuery,
  onSearchChange,
  turnoFiltro,
  onTurnoChange,
}: ReportsHeroBannerProps) {
  return (
    <Card className="relative rounded-2xl overflow-hidden bg-card border border-border ring-0 p-6 shadow-sm flex flex-col justify-between min-h-[140px] gap-0">
      {/* Background Suite Photo on the right with theme-aware gradient blending */}
      <div
        className="absolute right-0 top-0 bottom-0 w-1/2 sm:w-2/5 bg-cover bg-center pointer-events-none opacity-15 dark:opacity-35 mix-blend-luminosity"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80')`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-card via-card/95 to-transparent pointer-events-none" />

      {/* Top Filter Controls Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar reporte..."
            className="w-full h-9 rounded-xl pl-9 pr-3 text-xs bg-background/80 dark:bg-input/30 border-input"
          />
        </div>

        {/* Date Picker, Turn Selector & Export Button */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Range Picker */}
          <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-background/80 dark:bg-input/30 border border-input text-xs font-mono text-foreground">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <input
              type="date"
              aria-label="Fecha desde"
              value={fechaDesde}
              onChange={(e) => onFechaDesdeChange(e.target.value)}
              className="bg-transparent text-xs text-foreground focus:outline-none cursor-pointer dark:[color-scheme:dark]"
            />
            <span className="text-muted-foreground">-</span>
            <input
              type="date"
              aria-label="Fecha hasta"
              value={fechaHasta}
              onChange={(e) => onFechaHastaChange(e.target.value)}
              className="bg-transparent text-xs text-foreground focus:outline-none cursor-pointer dark:[color-scheme:dark]"
            />
            {isLoading && (
              <Loader2 className="w-3.5 h-3.5 text-primary animate-spin shrink-0" />
            )}
          </div>

          {/* Turn Filter */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-background/80 dark:bg-input/30 border border-input text-xs font-mono text-foreground">
            <select
              value={turnoFiltro}
              onChange={(e) => onTurnoChange(e.target.value as TurnoFiltroValue)}
              className="bg-transparent text-xs text-foreground focus:outline-none cursor-pointer"
            >
              <option value="TODOS" className="bg-popover text-popover-foreground">
                Todos los turnos
              </option>
              {WORK_SHIFTS.map((shift) => (
                <option
                  key={shift.id}
                  value={shift.id}
                  className="bg-popover text-popover-foreground"
                >
                  {formatShiftOptionLabel(shift)}
                </option>
              ))}
            </select>
          </div>

          {/* Export Button */}
          <Button
            type="button"
            onClick={onExport}
            size="sm"
            className="h-9 px-3.5 rounded-xl gap-1.5 font-semibold text-xs shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar</span>
          </Button>
        </div>
      </div>

      {/* Main Title & Subtitle */}
      <div className="relative z-10 pt-4">
        <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          Reportes gerenciales
        </h1>
        <p className="text-xs text-muted-foreground mt-1 max-w-xl">
          Toda la información de tu hotel en un solo lugar para tomar mejores decisiones.
        </p>
      </div>
    </Card>
  );
}
