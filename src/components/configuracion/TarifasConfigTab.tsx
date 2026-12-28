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
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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
      <Card className="p-5 gap-0 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-foreground tracking-tight">
                Cuadro General de Tarifas
              </h2>
              {isEditing ? (
                <Badge
                  variant="outline"
                  className="gap-1.5 px-2.5 py-0.5 text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Editando precios</span>
                </Badge>
              ) : (
                <Badge variant="secondary" className="gap-1.5 px-2.5 py-0.5 text-xs font-semibold">
                  <Eye className="w-3 h-3" />
                  <span>Vista solo lectura</span>
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {isEditing
                ? 'Modifique los valores deseados en las planillas y presione Guardar cambios para aplicarlos en Check-In y Check-Out.'
                : 'Planilla de precios por hora y categoría. Presione Editar precios cuando necesite actualizar valores.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isEditing ? (
              <Button
                type="button"
                onClick={() => setIsEditing(true)}
                className="gap-2 h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm shadow-sm cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                <span>Editar precios</span>
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={handleCancelClick}
                  className="gap-1.5 h-10 px-4 rounded-xl font-semibold text-sm cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Cancelar</span>
                </Button>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveClick}
                  className="gap-2 h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-sm cursor-pointer"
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
                </Button>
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
                  ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
                  : 'bg-blue-500/10 border-blue-500/25 text-blue-600 dark:text-blue-400'
              }`}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-foreground">Modo Feriado</h3>
                <Badge
                  variant="outline"
                  className={`px-2.5 py-0.5 text-xs font-mono font-semibold ${
                    esquemaActivoHoy === 'V_D_F'
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  Vigente hoy: {getEsquemaLabel(esquemaActivoHoy)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Al activar el Modo Feriado, el Check-In aplica automáticamente la planilla de Viernes, Sábado, Domingo y Feriados aunque hoy sea día de semana.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={esFeriadoHoy ? 'default' : 'outline'}
            disabled={isTogglingFeriado}
            onClick={() => onToggleFeriado(!esFeriadoHoy)}
            className={`gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer shrink-0 ${
              esFeriadoHoy
                ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 border-amber-400 shadow-sm'
                : 'hover:border-amber-500/50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{esFeriadoHoy ? 'Modo Feriado: ACTIVO' : 'Activar Modo Feriado'}</span>
          </Button>
        </div>
      </Card>

      {/* PLANILLA 1: Lunes a Jueves */}
      <Card className="p-0 gap-0 overflow-hidden shadow-sm">
        <div className="px-5 py-4 bg-amber-500/10 border-b border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-amber-800 dark:text-amber-200 tracking-tight uppercase">
              Lunes a Jueves
            </h3>
            <p className="text-xs text-amber-700/80 dark:text-amber-200/75 mt-0.5">
              Tarifas por tramo de 1½ h hasta 9 h — Habitaciones regulares
            </p>
          </div>
          {esquemaActivoHoy === 'L_J' && (
            <Badge
              variant="outline"
              className="px-3 py-1 rounded-lg bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-bold self-start sm:self-center"
            >
              En uso hoy
            </Badge>
          )}
        </div>

        <Table className="border-collapse text-left">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50 border-border">
              <TableHead
                scope="col"
                className="sticky left-0 z-10 bg-muted px-4 py-3.5 border-r border-border text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-extrabold uppercase tracking-wider min-w-[160px]"
              >
                Categoría
              </TableHead>
              {TRAMOS_L_J.map((min) => (
                <TableHead
                  key={min}
                  scope="col"
                  className="px-4 py-3.5 border-r last:border-r-0 border-border text-amber-800 dark:text-amber-200 text-center text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap min-w-[110px]"
                >
                  {formatDuracionMinutos(min)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {matrizTarifas.map((cat, catIdx) => {
              const { title, subtitle } = getCategoryDisplay(cat.categoria);
              return (
                <TableRow
                  key={cat.id}
                  className="odd:bg-card even:bg-muted/25 hover:bg-amber-500/5 border-border transition-colors"
                >
                  <TableCell className="sticky left-0 z-10 bg-card px-4 py-3.5 border-r border-border whitespace-nowrap">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold text-foreground text-sm sm:text-base">
                        {title}
                      </span>
                      {subtitle && (
                        <span className="text-xs text-muted-foreground font-medium">
                          ({subtitle})
                        </span>
                      )}
                    </div>
                  </TableCell>
                  {TRAMOS_L_J.map((min) => (
                    <TableCell
                      key={min}
                      className="px-3 py-3 border-r last:border-r-0 border-border text-right whitespace-nowrap"
                    >
                      {isEditing ? (
                        <div className="flex items-center justify-end gap-1">
                          <span className="text-muted-foreground font-mono text-sm font-bold">$</span>
                          <Input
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
                            className="w-24 sm:w-28 h-9 bg-background border-2 border-amber-500/50 px-2.5 py-1.5 text-sm sm:text-base text-right font-mono font-bold focus-visible:border-amber-500"
                          />
                        </div>
                      ) : (
                        <span className="font-mono font-bold text-sm sm:text-base text-foreground tabular-nums">
                          {formatPriceARS(cat.preciosLJ[min])}
                        </span>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* PLANILLA 2: Viernes, Sábado, Domingo y Feriados */}
      <Card className="p-0 gap-0 overflow-hidden shadow-sm">
        <div className="px-5 py-4 bg-orange-500/10 border-b border-orange-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-orange-800 dark:text-orange-200 tracking-tight uppercase">
              Viernes, Sábado, Domingo y Feriados
            </h3>
            <p className="text-xs text-orange-700/80 dark:text-orange-200/75 mt-0.5">
              Tarifas por tramo de 1 h hasta 6 h — Fines de semana y feriados
            </p>
          </div>
          {esquemaActivoHoy === 'V_D_F' && (
            <Badge
              variant="outline"
              className="px-3 py-1 rounded-lg bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-mono font-bold self-start sm:self-center"
            >
              En uso hoy
            </Badge>
          )}
        </div>

        <Table className="border-collapse text-left">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50 border-border">
              <TableHead
                scope="col"
                className="sticky left-0 z-10 bg-muted px-4 py-3.5 border-r border-border text-orange-800 dark:text-orange-200 text-xs sm:text-sm font-extrabold uppercase tracking-wider min-w-[160px]"
              >
                Categoría
              </TableHead>
              {TRAMOS_V_D_F.map((min) => (
                <TableHead
                  key={min}
                  scope="col"
                  className="px-4 py-3.5 border-r last:border-r-0 border-border text-orange-800 dark:text-orange-200 text-center text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap min-w-[105px]"
                >
                  {formatDuracionMinutos(min)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {matrizTarifas.map((cat, catIdx) => {
              const { title, subtitle } = getCategoryDisplay(cat.categoria);
              return (
                <TableRow
                  key={cat.id}
                  className="odd:bg-card even:bg-muted/25 hover:bg-orange-500/5 border-border transition-colors"
                >
                  <TableCell className="sticky left-0 z-10 bg-card px-4 py-3.5 border-r border-border whitespace-nowrap">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold text-foreground text-sm sm:text-base">
                        {title}
                      </span>
                      {subtitle && (
                        <span className="text-xs text-muted-foreground font-medium">
                          ({subtitle})
                        </span>
                      )}
                    </div>
                  </TableCell>
                  {TRAMOS_V_D_F.map((min) => (
                    <TableCell
                      key={min}
                      className="px-3 py-3 border-r last:border-r-0 border-border text-right whitespace-nowrap"
                    >
                      {isEditing ? (
                        <div className="flex items-center justify-end gap-1">
                          <span className="text-muted-foreground font-mono text-sm font-bold">$</span>
                          <Input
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
                            className="w-24 sm:w-28 h-9 bg-background border-2 border-orange-500/50 px-2.5 py-1.5 text-sm sm:text-base text-right font-mono font-bold focus-visible:border-orange-500"
                          />
                        </div>
                      ) : (
                        <span className="font-mono font-bold text-sm sm:text-base text-foreground tabular-nums">
                          {formatPriceARS(cat.preciosVDF[min])}
                        </span>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* PLANILLA 3: Habitación Swinger — Lunes a Lunes */}
      <Card className="p-0 gap-0 overflow-hidden shadow-sm">
        <div className="px-5 py-4 bg-fuchsia-500/10 border-b border-fuchsia-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-fuchsia-800 dark:text-fuchsia-200 tracking-tight uppercase flex items-center gap-2">
              <Users className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-300" />
              <span>Habitación Swinger — Lunes a Lunes</span>
            </h3>
            <p className="text-xs text-fuchsia-700/80 dark:text-fuchsia-200/75 mt-0.5">
              Tarifa única todos los días según cantidad de personas — Tramos de 1½ h, 2 h y 3 h
            </p>
          </div>
          <Badge
            variant="outline"
            className="px-3 py-1 rounded-lg bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-700 dark:text-fuchsia-300 text-xs font-mono font-bold self-start sm:self-center"
          >
            Lunes a Lunes
          </Badge>
        </div>

        <Table className="border-collapse text-left">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50 border-border">
              <TableHead
                scope="col"
                className="sticky left-0 z-10 bg-muted px-4 py-3.5 border-r border-border text-fuchsia-800 dark:text-fuchsia-200 text-xs sm:text-sm font-extrabold uppercase tracking-wider min-w-[180px]"
              >
                Cantidad de Personas
              </TableHead>
              {TRAMOS_SWINGER.map((min) => (
                <TableHead
                  key={min}
                  scope="col"
                  className="px-4 py-3.5 border-r last:border-r-0 border-border text-fuchsia-800 dark:text-fuchsia-200 text-center text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap min-w-[140px]"
                >
                  {formatDuracionMinutos(min)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {matrizSwinger.map((row, rowIdx) => (
              <TableRow
                key={row.id}
                className="odd:bg-card even:bg-muted/25 hover:bg-fuchsia-500/5 border-border transition-colors"
              >
                <TableCell className="sticky left-0 z-10 bg-card px-4 py-3.5 border-r border-border whitespace-nowrap">
                  <span className="font-bold text-foreground text-sm sm:text-base">
                    {row.personasLabel}
                  </span>
                </TableCell>
                {TRAMOS_SWINGER.map((min) => (
                  <TableCell
                    key={min}
                    className="px-3 py-3 border-r last:border-r-0 border-border text-right whitespace-nowrap"
                  >
                    {isEditing ? (
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-muted-foreground font-mono text-sm font-bold">$</span>
                        <Input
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
                          className="w-28 sm:w-32 h-9 bg-background border-2 border-fuchsia-500/50 px-2.5 py-1.5 text-sm sm:text-base text-right font-mono font-bold focus-visible:border-fuchsia-500"
                        />
                      </div>
                    ) : (
                      <span className="font-mono font-bold text-sm sm:text-base text-foreground tabular-nums">
                        {formatPriceARS(row.precios[min])}
                      </span>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
