'use client';

import React from 'react';
import { Plus, Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { LimpiezaKPIData, PersonalMucamaItem } from '@/types';

interface LimpiezaFilterBarProps {
  kpis: LimpiezaKPIData;
  filtroEstado: string;
  onFiltroEstadoChange: (estado: string) => void;
  filtroCategoria: string;
  onFiltroCategoriaChange: (cat: string) => void;
  filtroPersonal: string;
  onFiltroPersonalChange: (pers: string) => void;
  filtroEstadoTarea: string;
  onFiltroEstadoTareaChange: (est: string) => void;
  personalMucamas: PersonalMucamaItem[];
}

export function LimpiezaFilterBar({
  kpis,
  filtroEstado,
  onFiltroEstadoChange,
  filtroCategoria,
  onFiltroCategoriaChange,
  filtroPersonal,
  onFiltroPersonalChange,
  filtroEstadoTarea,
  onFiltroEstadoTareaChange,
  personalMucamas,
}: LimpiezaFilterBarProps) {
  const pills = [
    {
      id: 'TODAS',
      label: `Todas (${kpis.total})`,
      icon: Plus,
      activeStyle: 'bg-primary text-primary-foreground border-primary shadow-sm hover:bg-primary/90',
      inactiveStyle: 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground',
    },
    {
      id: 'DISPONIBLE',
      label: `Disponibles (${kpis.disponibles})`,
      icon: Check,
      activeStyle: 'bg-emerald-600 text-white border-emerald-600 shadow-sm hover:bg-emerald-600/90',
      inactiveStyle: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20',
    },
    {
      id: 'OCUPADA',
      label: `Ocupadas (${kpis.ocupadas})`,
      icon: Check,
      activeStyle: 'bg-blue-600 text-white border-blue-600 shadow-sm hover:bg-blue-600/90',
      inactiveStyle: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25 hover:bg-blue-500/20',
    },
    {
      id: 'LIMPIEZA',
      label: `En limpieza (${kpis.enLimpieza})`,
      icon: Check,
      activeStyle: 'bg-amber-600 text-white border-amber-600 shadow-sm hover:bg-amber-600/90',
      inactiveStyle: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/20',
    },
    {
      id: 'MANTENIMIENTO',
      label: `Mantenimiento (${kpis.mantenimiento})`,
      icon: Check,
      activeStyle: 'bg-pink-600 text-white border-pink-600 shadow-sm hover:bg-pink-600/90',
      inactiveStyle: 'bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/25 hover:bg-pink-500/20',
    },
  ];

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
      {/* Left Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {pills.map((pill) => {
          const Icon = pill.icon;
          const isActive = filtroEstado === pill.id;

          return (
            <Button
              key={pill.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onFiltroEstadoChange(pill.id)}
              className={`h-auto gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive ? pill.activeStyle : pill.inactiveStyle
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{pill.label}</span>
            </Button>
          );
        })}
      </div>

      {/* Right Dropdown Selectors */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Categoría */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Categoría</span>
          <div className="relative">
            <select
              value={filtroCategoria}
              onChange={(e) => onFiltroCategoriaChange(e.target.value)}
              className="appearance-none bg-card border border-border rounded-xl pl-3 pr-8 py-1.5 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option value="TODAS">Todas</option>
              <option value="Estándar">Estándar</option>
              <option value="Temática">Temática</option>
              <option value="Superior">Superior</option>
              <option value="Zen">Zen</option>
              <option value="Premium">Premium</option>
              <option value="Swinger">Swinger</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Personal */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Personal</span>
          <div className="relative">
            <select
              value={filtroPersonal}
              onChange={(e) => onFiltroPersonalChange(e.target.value)}
              className="appearance-none bg-card border border-border rounded-xl pl-3 pr-8 py-1.5 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option value="TODOS">Todos</option>
              {personalMucamas.map((p) => (
                <option key={p.id} value={p.nombre}>
                  {p.nombre}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Estado */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Estado</span>
          <div className="relative">
            <select
              value={filtroEstadoTarea}
              onChange={(e) => onFiltroEstadoTareaChange(e.target.value)}
              className="appearance-none bg-card border border-border rounded-xl pl-3 pr-8 py-1.5 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option value="TODOS">Todos</option>
              <option value="EN_PROCESO">En proceso</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="FINALIZADA">Finalizada</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
