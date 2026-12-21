'use client';

import React from 'react';
import { Phone } from 'lucide-react';
import type { PersonalInfoItem } from '@/types';

interface PersonalTableProps {
  empleados: PersonalInfoItem[];
  selectedEmpleadoId?: string;
  onSelectEmpleado: (emp: PersonalInfoItem) => void;
}

export function PersonalTable({
  empleados,
  selectedEmpleadoId,
  onSelectEmpleado,
}: PersonalTableProps) {
  return (
    <div className="rounded-2xl border border-[#1e293b] bg-[#0c142b] overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-zinc-300">
          <thead className="bg-[#111a38] text-zinc-400 font-semibold uppercase text-[10px] tracking-wider border-b border-[#1e293b]">
            <tr>
              <th className="py-3.5 px-4">Personal</th>
              <th className="py-3.5 px-4">DNI</th>
              <th className="py-3.5 px-4">Cargo</th>
              <th className="py-3.5 px-4">Turno</th>
              <th className="py-3.5 px-4">Horario</th>
              <th className="py-3.5 px-4">Teléfono</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]">
            {empleados.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-zinc-500">
                  No se encontró personal con los filtros aplicados.
                </td>
              </tr>
            ) : (
              empleados.map((emp) => {
                const isSelected = selectedEmpleadoId === emp.id;

                return (
                  <tr
                    key={emp.id}
                    onClick={() => onSelectEmpleado(emp)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-950/40 border-l-2 border-l-blue-500'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Personal con Avatar y Nombre */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-800 shrink-0 border border-slate-700">
                          <img
                            src={emp.avatarUrl.replace(/([?&])w=\d+/, '$1w=120')}
                            alt={emp.nombreCompleto}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="font-semibold text-white">
                          {emp.nombreCompleto}
                        </span>
                      </div>
                    </td>

                    {/* DNI */}
                    <td className="py-3 px-4 font-mono text-zinc-300">{emp.dni}</td>

                    {/* Cargo */}
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          emp.cargo === 'Encargada'
                            ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                            : emp.cargo === 'Recepcionista'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-pink-500/15 text-pink-300 border-pink-500/30'
                        }`}
                      >
                        {emp.cargo}
                      </span>
                    </td>

                    {/* Turno */}
                    <td className="py-3 px-4 text-zinc-300 font-medium">{emp.turno}</td>

                    {/* Horario */}
                    <td className="py-3 px-4 font-mono text-zinc-400">
                      {emp.horarioProgramado}
                    </td>

                    {/* Teléfono */}
                    <td className="py-3 px-4 font-mono text-zinc-300">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-zinc-500" />
                        <span>{emp.telefono}</span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
