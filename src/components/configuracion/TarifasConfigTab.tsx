'use client';

import React from 'react';
import type { MatrizTarifaCategoria } from '@/types';
import {
  TRAMOS_L_J,
  TRAMOS_V_D_F,
  formatDuracionMinutos,
  detectEsquemaHoy,
  getEsquemaLabel,
} from '@/lib/tariffs/hotelMatrix';
import { DollarSign, BedDouble, Calendar, Sparkles } from 'lucide-react';

interface TarifasConfigTabProps {
  matrizTarifas: MatrizTarifaCategoria[];
  esFeriadoHoy: boolean;
  onChangeMatriz: (updated: MatrizTarifaCategoria[]) => void;
  onToggleFeriado: (next: boolean) => void;
  isTogglingFeriado?: boolean;
}

export function TarifasConfigTab({
  matrizTarifas,
  esFeriadoHoy,
  onChangeMatriz,
  onToggleFeriado,
  isTogglingFeriado = false,
}: TarifasConfigTabProps) {
  const esquemaActivoHoy = detectEsquemaHoy(esFeriadoHoy);

  const handlePriceChange = (
    catIndex: number,
    esquema: 'preciosLJ' | 'preciosVDF',
    tramoMinutos: number,
    value: number
  ) => {
    const updated = matrizTarifas.map((cat, idx) => {
      if (idx !== catIndex) return cat;
      return {
        ...cat,
        [esquema]: {
          ...cat[esquema],
          [tramoMinutos]: Math.max(0, value),
        },
      };
    });
    onChangeMatriz(updated);
  };

  return (
    <div className="space-y-6">
      {/* Control de Modo Feriado */}
      <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              esFeriadoHoy
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'bg-blue-500/15 border-blue-500/30 text-blue-400'
            }`}
          >
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-white">Modo Feriado</h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                  esquemaActivoHoy === 'V_D_F'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                }`}
              >
                Vigente hoy: {getEsquemaLabel(esquemaActivoHoy)}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Al activar el Modo Feriado, el Check-In aplica automáticamente el cuadro de tarifas de Viernes, Sábado, Domingo y Feriados (1 h a 6 h) aunque hoy sea día de semana.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isTogglingFeriado}
          onClick={() => onToggleFeriado(!esFeriadoHoy)}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 disabled:opacity-60 ${
            esFeriadoHoy
              ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow-lg shadow-amber-500/20'
              : 'bg-[#080d1d] text-zinc-300 border-[#1e293b] hover:border-amber-500/50 hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{esFeriadoHoy ? 'Modo Feriado: ACTIVO' : 'Activar Modo Feriado'}</span>
        </button>
      </div>

      {/* Cuadro 1: Lunes a Jueves */}
      <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-5">
        <div className="border-b border-[#1e293b] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-400" />
              <span>Tarifas Lunes a Jueves</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Tramos habilitados de 1½ h hasta 9 h por categoría de habitación.
            </p>
          </div>
          {esquemaActivoHoy === 'L_J' && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-semibold self-start">
              Esquema en uso hoy
            </span>
          )}
        </div>

        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-800">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-[#080d1d] text-zinc-400 border-b border-[#1e293b] text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-3 py-3">Categoría</th>
                {TRAMOS_L_J.map((min) => (
                  <th key={min} scope="col" className="px-3 py-3 whitespace-nowrap">
                    {formatDuracionMinutos(min)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/60">
              {matrizTarifas.map((cat, catIdx) => (
                <tr key={cat.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                        <BedDouble className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-bold text-white text-xs">{cat.categoria}</span>
                    </div>
                  </td>
                  {TRAMOS_L_J.map((min) => (
                    <td key={min} className="px-2 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span className="text-zinc-500 font-mono text-[11px]">$</span>
                        <input
                          type="number"
                          step="500"
                          min="0"
                          value={cat.preciosLJ[min] ?? 0}
                          onChange={(e) =>
                            handlePriceChange(
                              catIdx,
                              'preciosLJ',
                              min,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-24 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cuadro 2: Viernes, Sábado, Domingo y Feriados */}
      <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-5">
        <div className="border-b border-[#1e293b] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-400" />
              <span>Tarifas Viernes, Sábado, Domingo y Feriados</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Tramos habilitados de 1 h hasta 6 h por categoría de habitación.
            </p>
          </div>
          {esquemaActivoHoy === 'V_D_F' && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono font-semibold self-start">
              Esquema en uso hoy
            </span>
          )}
        </div>

        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-800">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-[#080d1d] text-zinc-400 border-b border-[#1e293b] text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-3 py-3">Categoría</th>
                {TRAMOS_V_D_F.map((min) => (
                  <th key={min} scope="col" className="px-3 py-3 whitespace-nowrap">
                    {formatDuracionMinutos(min)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/60">
              {matrizTarifas.map((cat, catIdx) => (
                <tr key={cat.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                        <BedDouble className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-bold text-white text-xs">{cat.categoria}</span>
                    </div>
                  </td>
                  {TRAMOS_V_D_F.map((min) => (
                    <td key={min} className="px-2 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span className="text-zinc-500 font-mono text-[11px]">$</span>
                        <input
                          type="number"
                          step="500"
                          min="0"
                          value={cat.preciosVDF[min] ?? 0}
                          onChange={(e) =>
                            handlePriceChange(
                              catIdx,
                              'preciosVDF',
                              min,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-24 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
