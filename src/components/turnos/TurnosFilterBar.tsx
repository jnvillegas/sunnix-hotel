'use client';

import React from 'react';
import { Calendar, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface TurnosFilterBarProps {
  filtroTipo: string;
  onFiltroTipoChange: (val: string) => void;
  filtroEstado: string;
  onFiltroEstadoChange: (val: string) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
}

export function TurnosFilterBar({
  filtroTipo,
  onFiltroTipoChange,
  filtroEstado,
  onFiltroEstadoChange,
  searchQuery,
  onSearchChange,
}: TurnosFilterBarProps) {
  const pills = [
    { id: 'TODAS', label: 'Todas las reservas' },
    { id: 'PERNOCTE', label: 'Pernoctes' },
    { id: 'TURNOS', label: 'Turnos express' },
    { id: 'CONFIRMADA', label: 'Confirmadas' },
    { id: 'EN_CURSO', label: 'En curso' },
  ];

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
      {/* Date Switcher + Filter Pills */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date Switcher */}
        <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-xl shadow-xs">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <div className="flex items-center gap-2 px-2 text-xs font-mono font-semibold text-foreground">
            <Calendar className="w-3.5 h-3.5 text-primary" />
            <span>Hoy, 22 de Octubre</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {pills.map((p) => {
            const isActive =
              (p.id === 'TODAS' && filtroTipo === 'TODAS' && filtroEstado === 'TODAS') ||
              p.id === filtroTipo ||
              p.id === filtroEstado;

            return (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={isActive ? 'default' : 'outline'}
                onClick={() => {
                  if (p.id === 'TODAS') {
                    onFiltroTipoChange('TODAS');
                    onFiltroEstadoChange('TODAS');
                  } else if (p.id === 'PERNOCTE' || p.id === 'TURNOS') {
                    onFiltroTipoChange(p.id);
                  } else {
                    onFiltroEstadoChange(p.id);
                  }
                }}
                className={`h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'shadow-sm'
                    : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted'
                }`}
              >
                {p.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative w-full sm:w-64">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por huésped, suite o patente..."
          className="h-9 bg-card border-border rounded-xl pl-9 pr-3 text-xs md:text-xs text-foreground placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );
}
