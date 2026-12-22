'use client';

import React from 'react';
import { ChevronDown, Search } from 'lucide-react';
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
          <span className="text-xs text-zinc-400 font-medium">Turno</span>
          <div className="relative">
            <select
              value={filtroTurno}
              onChange={(e) => onTurnoChange(e.target.value)}
              className="appearance-none bg-[#0c142b] border border-[#1e293b] rounded-xl pl-3 pr-8 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="TODOS">Todos los turnos</option>
              {WORK_SHIFTS.map((shift) => (
                <option key={shift.id} value={shift.nombre}>
                  {formatShiftOptionLabel(shift)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          </div>
        </div>

        {/* Cargo */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-medium">Cargo</span>
          <div className="relative">
            <select
              value={filtroCargo}
              onChange={(e) => onCargoChange(e.target.value)}
              className="appearance-none bg-[#0c142b] border border-[#1e293b] rounded-xl pl-3 pr-8 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="TODOS">Todos</option>
              <option value="Encargada">Encargada</option>
              <option value="Recepcionista">Recepcionista</option>
              <option value="Mucama">Mucama</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Right Search Input */}
      <div className="relative w-full sm:w-64">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por nombre o DNI..."
          className="w-full bg-[#0c142b] border border-[#1e293b] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
        />
      </div>
    </div>
  );
}
