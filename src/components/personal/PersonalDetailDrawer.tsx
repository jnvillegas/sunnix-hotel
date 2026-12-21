'use client';

import React from 'react';
import {
  CreditCard,
  Calendar,
  Clock,
  Phone,
  Briefcase,
  X,
} from 'lucide-react';
import type { PersonalInfoItem } from '@/types';

interface PersonalDetailDrawerProps {
  empleado: PersonalInfoItem | null;
  onClose?: () => void;
}

export function PersonalDetailDrawer({
  empleado,
  onClose,
}: PersonalDetailDrawerProps) {
  if (!empleado) {
    return (
      <div className="rounded-2xl border border-[#1e293b] bg-[#0c142b] p-6 text-center text-zinc-500 text-xs">
        Seleccione una persona del listado para ver su ficha de información.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#1e293b] bg-[#0c142b] p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
        <h3 className="text-sm font-bold text-white tracking-tight">
          Ficha del personal
        </h3>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-500 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Avatar & Profile */}
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-800 shrink-0 border border-slate-700">
          <img
            src={empleado.avatarUrl}
            alt={empleado.nombreCompleto}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h4 className="text-sm font-extrabold text-white">
            {empleado.nombreCompleto}
          </h4>
          <span className="text-xs text-zinc-400 font-medium">
            {empleado.cargo}
          </span>
        </div>
      </div>

      {/* Information Details */}
      <div className="space-y-3 text-xs pt-1">
        <div className="flex items-center gap-2.5 text-zinc-300">
          <CreditCard className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          <span className="text-zinc-400">DNI:</span>
          <span className="font-mono text-white font-medium">{empleado.dni}</span>
        </div>

        <div className="flex items-center gap-2.5 text-zinc-300">
          <Briefcase className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="text-zinc-400">Cargo:</span>
          <span className="text-white font-medium">{empleado.cargo}</span>
        </div>

        <div className="flex items-center gap-2.5 text-zinc-300">
          <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-zinc-400">Turno asignado:</span>
          <span className="text-white font-medium">{empleado.turno}</span>
        </div>

        <div className="flex items-center gap-2.5 text-zinc-300">
          <Clock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span className="text-zinc-400">Horario:</span>
          <span className="font-mono text-white font-medium">
            {empleado.horarioProgramado}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-zinc-300">
          <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="text-zinc-400">Teléfono:</span>
          <span className="font-mono text-white font-medium">
            {empleado.telefono}
          </span>
        </div>
      </div>
    </div>
  );
}
