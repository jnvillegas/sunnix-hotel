'use client';

import React from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { WORK_SHIFTS, formatShiftOptionLabel } from '@/lib/shifts/workShifts';

interface PersonalFilterBarProps {
  filtroTurno: string;
  onTurnoChange: (t: string) => void;
  filtroCargo: string;
  onCargoChange: (c: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export function PersonalFilterBar({
  filtroTurno,
  onTurnoChange,
  filtroCargo,
  onCargoChange,
  searchQuery,
  onSearchChange,
}: PersonalFilterBarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
      {/* Left Dropdown Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Turno */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Turno</span>
          <div className="relative">
            <select
              value={filtroTurno}
              onChange={(e) => onTurnoChange(e.target.value)}
              className="appearance-none bg-card dark:bg-input/30 border border-border rounded-xl pl-3 pr-8 py-1.5 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 cursor-pointer"
            >
              <option value="TODOS" className="bg-popover text-popover-foreground">
                Todos los turnos
              </option>
              {WORK_SHIFTS.map((shift) => (
                <option
                  key={shift.id}
                  value={shift.nombre}
                  className="bg-popover text-popover-foreground"
                >
                  {formatShiftOptionLabel(shift)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Cargo */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Cargo</span>
          <div className="relative">
            <select
              value={filtroCargo}
              onChange={(e) => onCargoChange(e.target.value)}
              className="appearance-none bg-card dark:bg-input/30 border border-border rounded-xl pl-3 pr-8 py-1.5 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 cursor-pointer"
            >
              <option value="TODOS" className="bg-popover text-popover-foreground">
                Todos
              </option>
              <option value="Encargada" className="bg-popover text-popover-foreground">
                Encargada
              </option>
              <option value="Recepcionista" className="bg-popover text-popover-foreground">
                Recepcionista
              </option>
              <option value="Mucama" className="bg-popover text-popover-foreground">
                Mucama
              </option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Right Search Input */}
      <div className="relative w-full sm:w-64">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por nombre, usuario o DNI..."
          className="h-8 rounded-xl bg-card pl-9 pr-3 text-xs md:text-xs text-foreground"
        />
      </div>
    </div>
  );
}
