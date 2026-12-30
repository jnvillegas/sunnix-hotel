'use client';

import React from 'react';
import { Calendar, ChevronLeft, ChevronRight, Search, Filter, Loader2 } from 'lucide-react';
import type { IngresosEgresosPeriodo } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

interface IngresosEgresosFilterBarProps {
  selectedPeriodo: IngresosEgresosPeriodo;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  isLoadingMonth?: boolean;
  filtroTipo: string;
  onFiltroTipoChange: (val: string) => void;
  filtroCategoria: string;
  onFiltroCategoriaChange: (val: string) => void;
  filtroMedioPago: string;
  onFiltroMedioPagoChange: (val: string) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
}

export function IngresosEgresosFilterBar({
  selectedPeriodo,
  onPreviousMonth,
  onNextMonth,
  isLoadingMonth = false,
  filtroTipo,
  onFiltroTipoChange,
  filtroCategoria,
  onFiltroCategoriaChange,
  filtroMedioPago,
  onFiltroMedioPagoChange,
  searchQuery,
  onSearchChange,
}: IngresosEgresosFilterBarProps) {
  const monthLabel = `${MONTH_NAMES_ES[selectedPeriodo.month - 1] ?? ''} ${selectedPeriodo.year}`;

  const quickPills = [
    { id: 'TODOS', label: 'Todos', type: 'ALL', cat: 'ALL' },
    { id: 'INGRESO', label: 'Ingresos (+)', type: 'INGRESO', cat: 'ALL' },
    { id: 'EGRESO', label: 'Egresos (-)', type: 'EGRESO', cat: 'ALL' },
    { id: 'ESTADIAS', label: 'Estadías', type: 'INGRESO', cat: 'ESTADIAS' },
    { id: 'BAR_ROOM_SERVICE', label: 'Bar & Room Service', type: 'INGRESO', cat: 'BAR_ROOM_SERVICE' },
    { id: 'INSUMOS', label: 'Insumos', type: 'EGRESO', cat: 'INSUMOS' },
    { id: 'MANTENIMIENTO', label: 'Mantenimiento', type: 'EGRESO', cat: 'MANTENIMIENTO' },
  ];

  return (
    <div className="flex flex-col gap-3 pt-1">
      {/* Upper row: Date switcher, quick pills & payment method */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Date Switcher */}
        <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-xl shadow-xs">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onPreviousMonth}
            aria-label="Mes anterior"
            className="rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <div className="flex items-center justify-center gap-2 px-2 min-w-[132px] text-xs font-mono font-semibold text-foreground">
            {isLoadingMonth ? (
              <Loader2 className="w-3.5 h-3.5 text-primary animate-spin shrink-0" />
            ) : (
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            )}
            <span>{monthLabel}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onNextMonth}
            aria-label="Mes siguiente"
            className="rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none flex-1">
          {quickPills.map((p) => {
            const isActive =
              (p.id === 'TODOS' && filtroTipo === 'ALL' && filtroCategoria === 'ALL') ||
              (p.type === filtroTipo && p.cat === filtroCategoria);

            return (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={isActive ? 'default' : 'outline'}
                onClick={() => {
                  onFiltroTipoChange(p.type);
                  onFiltroCategoriaChange(p.cat);
                }}
                className={`h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'shadow-xs'
                    : 'bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                {p.label}
              </Button>
            );
          })}
        </div>

        {/* Medio de Pago Selector */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={filtroMedioPago}
              onChange={(e) => onFiltroMedioPagoChange(e.target.value)}
              className="h-8 bg-card border border-input rounded-xl px-3 py-1 text-xs text-foreground font-medium focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring transition-colors cursor-pointer appearance-none pr-8"
            >
              <option value="ALL">Todos los medios</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
            </select>
            <Filter className="w-3 h-3 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative w-full">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por concepto, comprobante, suite vinculada o responsable..."
          className="h-9 w-full bg-card border-input rounded-xl pl-9 pr-3 text-xs md:text-xs"
        />
      </div>
    </div>
  );
}
