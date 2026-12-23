'use client';

import React, { useState } from 'react';
import type { MatrizTarifaCategoria, MatrizTarifaSwinger } from '@/types';
import {
  TRAMOS_L_J,
  TRAMOS_V_D_F,
  TRAMOS_SWINGER,
  formatDuracionMinutos,
  detectEsquemaHoy,
  getEsquemaLabel,
} from '@/lib/tariffs/hotelMatrix';
import {
  Calendar,
  Eye,
  Loader2,
  Pencil,
  Save,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface TarifasConfigTabProps {
  matrizTarifas: MatrizTarifaCategoria[];
  matrizSwinger: MatrizTarifaSwinger[];
  esFeriadoHoy: boolean;
  onChangeMatriz: (updated: MatrizTarifaCategoria[]) => void;
  onChangeMatrizSwinger: (updated: MatrizTarifaSwinger[]) => void;
  onSaveTarifas: () => Promise<boolean>;
  onCancelTarifas: () => void;
  onToggleFeriado: (next: boolean) => void;
  isSaving?: boolean;
  isTogglingFeriado?: boolean;
}

function formatPriceARS(value: number | undefined): string {
  const safe = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return `$ ${safe.toLocaleString('es-AR')}`;
}

function getCategoryDisplay(categoria: string): { title: string; subtitle?: string } {
  if (categoria.toLowerCase() === 'zen') {
    return { title: 'Zen', subtitle: 'Kamasutra' };
  }
  return { title: categoria };
}

export function TarifasConfigTab({
  matrizTarifas,
  matrizSwinger,
  esFeriadoHoy,
  onChangeMatriz,
  onChangeMatrizSwinger,
  onSaveTarifas,
  onCancelTarifas,
  onToggleFeriado,
  isSaving = false,
  isTogglingFeriado = false,
}: TarifasConfigTabProps) {
  const [isEditing, setIsEditing] = useState(false);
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

  const handleSwingerPriceChange = (
    rowIndex: number,
    tramoMinutos: number,
    value: number
  ) => {
    const updated = matrizSwinger.map((row, idx) => {
      if (idx !== rowIndex) return row;
      return {
        ...row,
        precios: {
          ...row.precios,
          [tramoMinutos]: Math.max(0, value),
        },
      };
    });
    onChangeMatrizSwinger(updated);
  };

  const handleSaveClick = async () => {
    const ok = await onSaveTarifas();
    if (ok) {
      setIsEditing(false);
    }
  };

  const handleCancelClick = () => {
    onCancelTarifas();
    setIsEditing(false);
  };

  return (
    <div className="space-y-6">
      {/* Barra Superior: Modo Lectura / Edición + Modo Feriado */}
      <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-white tracking-tight">
                Cuadro General de Tarifas
              </h2>
              {isEditing ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/40">
                  <Pencil className="w-3 h-3" />
                  <span>Editando precios</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-zinc-300 border border-slate-700">
                  <Eye className="w-3 h-3" />
                  <span>Vista solo lectura</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              {isEditing
                ? 'Modifique los valores deseados en las planillas y presione Guardar cambios para aplicarlos en Check-In y Check-Out.'
                : 'Planilla de precios por hora y categoría. Presione Editar precios cuando necesite actualizar valores.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isEditing ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm transition-colors shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                <span>Editar precios</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleCancelClick}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#080d1d] hover:bg-slate-800 border border-slate-700 text-zinc-300 hover:text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  <span>Cancelar</span>
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveClick}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors shadow-lg shadow-emerald-600/25 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Guardar cambios</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Control de Modo Feriado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                  className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${
                    esquemaActivoHoy === 'V_D_F'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  Vigente hoy: {getEsquemaLabel(esquemaActivoHoy)}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Al activar el Modo Feriado, el Check-In aplica automáticamente la planilla de Viernes, Sábado, Domingo y Feriados aunque hoy sea día de semana.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isTogglingFeriado}
            onClick={() => onToggleFeriado(!esFeriadoHoy)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 disabled:opacity-60 ${
              esFeriadoHoy
                ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow-lg shadow-amber-500/20'
                : 'bg-[#080d1d] text-zinc-200 border-[#27344d] hover:border-amber-500/50 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{esFeriadoHoy ? 'Modo Feriado: ACTIVO' : 'Activar Modo Feriado'}</span>
          </button>
        </div>
      </div>

      {/* PLANILLA 1: Lunes a Jueves */}
      <div className="bg-[#0b1329] border-2 border-[#1e293b] rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 bg-amber-500/15 border-b-2 border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-amber-200 tracking-tight uppercase">
              Lunes a Jueves
            </h3>
            <p className="text-xs text-amber-100/75 mt-0.5">
              Tarifas por tramo de 1½ h hasta 9 h — Habitaciones regulares
            </p>
          </div>
          {esquemaActivoHoy === 'L_J' && (
            <span className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-mono font-bold self-start sm:self-center">
              En uso hoy
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#080e20] text-amber-200">
                <th
                  scope="col"
                  className="px-4 py-3.5 border border-[#24324d] text-xs sm:text-sm font-extrabold uppercase tracking-wider min-w-[160px]"
                >
                  Categoría
                </th>
                {TRAMOS_L_J.map((min) => (
                  <th
                    key={min}
                    scope="col"
                    className="px-4 py-3.5 border border-[#24324d] text-center text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap min-w-[110px]"
                  >
                    {formatDuracionMinutos(min)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrizTarifas.map((cat, catIdx) => {
                const { title, subtitle } = getCategoryDisplay(cat.categoria);
                return (
                  <tr
                    key={cat.id}
                    className="odd:bg-[#0b1329] even:bg-[#101c3a]/80 hover:bg-amber-500/5 transition-colors"
                  >
                    <td className="px-4 py-3.5 border border-[#24324d] whitespace-nowrap">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-white text-sm sm:text-base">
                          {title}
                        </span>
                        {subtitle && (
                          <span className="text-xs text-zinc-400 font-medium">
                            ({subtitle})
                          </span>
                        )}
                      </div>
                    </td>
                    {TRAMOS_L_J.map((min) => (
                      <td
                        key={min}
                        className="px-3 py-3 border border-[#24324d] text-right whitespace-nowrap"
                      >
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-zinc-400 font-mono text-sm font-bold">$</span>
                            <input
                              type="number"
                              step="25"
                              min="0"
                              aria-label={`${cat.categoria} Lunes a Jueves ${formatDuracionMinutos(min)}`}
                              value={cat.preciosLJ[min] ?? 0}
                              onChange={(e) =>
                                handlePriceChange(
                                  catIdx,
                                  'preciosLJ',
                                  min,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className="w-24 sm:w-28 bg-[#060b18] border-2 border-amber-500/50 rounded-lg px-2.5 py-1.5 text-sm sm:text-base text-right text-white font-mono font-bold focus:outline-none focus:border-amber-400"
                            />
                          </div>
                        ) : (
                          <span className="font-mono font-bold text-sm sm:text-base text-zinc-100 tabular-nums">
                            {formatPriceARS(cat.preciosLJ[min])}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PLANILLA 2: Viernes, Sábado, Domingo y Feriados */}
      <div className="bg-[#0b1329] border-2 border-[#1e293b] rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 bg-orange-500/15 border-b-2 border-orange-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-orange-200 tracking-tight uppercase">
              Viernes, Sábado, Domingo y Feriados
            </h3>
            <p className="text-xs text-orange-100/75 mt-0.5">
              Tarifas por tramo de 1 h hasta 6 h — Fines de semana y feriados
            </p>
          </div>
          {esquemaActivoHoy === 'V_D_F' && (
            <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-mono font-bold self-start sm:self-center">
              En uso hoy
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#080e20] text-orange-200">
                <th
                  scope="col"
                  className="px-4 py-3.5 border border-[#24324d] text-xs sm:text-sm font-extrabold uppercase tracking-wider min-w-[160px]"
                >
                  Categoría
                </th>
                {TRAMOS_V_D_F.map((min) => (
                  <th
                    key={min}
                    scope="col"
                    className="px-4 py-3.5 border border-[#24324d] text-center text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap min-w-[105px]"
                  >
                    {formatDuracionMinutos(min)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrizTarifas.map((cat, catIdx) => {
                const { title, subtitle } = getCategoryDisplay(cat.categoria);
                return (
                  <tr
                    key={cat.id}
                    className="odd:bg-[#0b1329] even:bg-[#101c3a]/80 hover:bg-orange-500/5 transition-colors"
                  >
                    <td className="px-4 py-3.5 border border-[#24324d] whitespace-nowrap">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-white text-sm sm:text-base">
                          {title}
                        </span>
                        {subtitle && (
                          <span className="text-xs text-zinc-400 font-medium">
                            ({subtitle})
                          </span>
                        )}
                      </div>
                    </td>
                    {TRAMOS_V_D_F.map((min) => (
                      <td
                        key={min}
                        className="px-3 py-3 border border-[#24324d] text-right whitespace-nowrap"
                      >
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-zinc-400 font-mono text-sm font-bold">$</span>
                            <input
                              type="number"
                              step="25"
                              min="0"
                              aria-label={`${cat.categoria} Fin de semana ${formatDuracionMinutos(min)}`}
                              value={cat.preciosVDF[min] ?? 0}
                              onChange={(e) =>
                                handlePriceChange(
                                  catIdx,
                                  'preciosVDF',
                                  min,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className="w-24 sm:w-28 bg-[#060b18] border-2 border-orange-500/50 rounded-lg px-2.5 py-1.5 text-sm sm:text-base text-right text-white font-mono font-bold focus:outline-none focus:border-orange-400"
                            />
                          </div>
                        ) : (
                          <span className="font-mono font-bold text-sm sm:text-base text-zinc-100 tabular-nums">
                            {formatPriceARS(cat.preciosVDF[min])}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PLANILLA 3: Habitación Swinger — Lunes a Lunes */}
      <div className="bg-[#0b1329] border-2 border-[#1e293b] rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 bg-fuchsia-500/15 border-b-2 border-fuchsia-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-fuchsia-200 tracking-tight uppercase flex items-center gap-2">
              <Users className="w-5 h-5 text-fuchsia-300" />
              <span>Habitación Swinger — Lunes a Lunes</span>
            </h3>
            <p className="text-xs text-fuchsia-100/75 mt-0.5">
              Tarifa única todos los días según cantidad de personas — Tramos de 1½ h, 2 h y 3 h
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-mono font-bold self-start sm:self-center">
            Lunes a Lunes
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#080e20] text-fuchsia-200">
                <th
                  scope="col"
                  className="px-4 py-3.5 border border-[#24324d] text-xs sm:text-sm font-extrabold uppercase tracking-wider min-w-[180px]"
                >
                  Cantidad de Personas
                </th>
                {TRAMOS_SWINGER.map((min) => (
                  <th
                    key={min}
                    scope="col"
                    className="px-4 py-3.5 border border-[#24324d] text-center text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap min-w-[140px]"
                  >
                    {formatDuracionMinutos(min)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrizSwinger.map((row, rowIdx) => (
                <tr
                  key={row.id}
                  className="odd:bg-[#0b1329] even:bg-[#101c3a]/80 hover:bg-fuchsia-500/5 transition-colors"
                >
                  <td className="px-4 py-3.5 border border-[#24324d] whitespace-nowrap">
                    <span className="font-bold text-white text-sm sm:text-base">
                      {row.personasLabel}
                    </span>
                  </td>
                  {TRAMOS_SWINGER.map((min) => (
                    <td
                      key={min}
                      className="px-3 py-3 border border-[#24324d] text-right whitespace-nowrap"
                    >
                      {isEditing ? (
                        <div className="flex items-center justify-end gap-1">
                          <span className="text-zinc-400 font-mono text-sm font-bold">$</span>
                          <input
                            type="number"
                            step="500"
                            min="0"
                            aria-label={`Swinger ${row.personasLabel} ${formatDuracionMinutos(min)}`}
                            value={row.precios[min] ?? 0}
                            onChange={(e) =>
                              handleSwingerPriceChange(
                                rowIdx,
                                min,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-28 sm:w-32 bg-[#060b18] border-2 border-fuchsia-500/50 rounded-lg px-2.5 py-1.5 text-sm sm:text-base text-right text-white font-mono font-bold focus:outline-none focus:border-fuchsia-400"
                          />
                        </div>
                      ) : (
                        <span className="font-mono font-bold text-sm sm:text-base text-zinc-100 tabular-nums">
                          {formatPriceARS(row.precios[min])}
                        </span>
                      )}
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
