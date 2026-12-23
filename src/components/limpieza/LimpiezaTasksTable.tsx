'use client';

import React from 'react';
import { Eye, CheckCircle2, Play, MoreHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { TareaLimpiezaItem } from '@/types';

interface LimpiezaTasksTableProps {
  tareas: TareaLimpiezaItem[];
  onSelectTarea: (tarea: TareaLimpiezaItem) => void;
  onFinalizarDirecto?: (habitacionId: string) => void;
}

export function LimpiezaTasksTable({
  tareas,
  onSelectTarea,
  onFinalizarDirecto,
}: LimpiezaTasksTableProps) {
  return (
    <Card className="rounded-2xl border border-border ring-0 bg-card p-5 shadow-sm space-y-4 gap-0">
      <div>
        <h3 className="text-base font-bold text-foreground tracking-tight">
          Tareas de limpieza pendientes y en proceso
        </h3>
      </div>

      <Table className="text-xs text-foreground">
        <TableHeader className="bg-muted/50">
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Habitación
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Categoría
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Estado
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Salida huésped
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Inicio limpieza
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Tiempo estimado
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Personal asignado
            </TableHead>
            <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider text-center">
              Acciones
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border">
          {tareas.map((t) => {
            const isEnProceso = t.estado === 'EN_PROCESO';

            return (
              <TableRow
                key={t.id}
                className="border-border hover:bg-muted/50 transition-colors cursor-pointer group"
                onClick={() => onSelectTarea(t)}
              >
                <TableCell className="py-3 px-4 font-bold text-foreground">
                  {t.numero}
                </TableCell>
                <TableCell className="py-3 px-4 text-muted-foreground">
                  {t.categoria}
                </TableCell>
                <TableCell className="py-3 px-4">
                  <Badge
                    variant="outline"
                    className={`h-auto px-2.5 py-1 text-[11px] font-semibold ${
                      isEnProceso
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                        : 'bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/25'
                    }`}
                  >
                    {isEnProceso ? 'En proceso' : 'Pendiente'}
                  </Badge>
                </TableCell>
                <TableCell className="py-3 px-4 font-mono text-foreground">
                  {t.horaSalidaHuesped}
                </TableCell>
                <TableCell className="py-3 px-4 font-mono text-muted-foreground">
                  {t.horaInicioLimpieza || '—'}
                </TableCell>
                <TableCell className="py-3 px-4 text-muted-foreground">
                  {t.tiempoEstimadoMinutos} min
                </TableCell>
                <TableCell className="py-3 px-4 font-medium text-foreground">
                  {t.personalAsignadoNombre || '—'}
                </TableCell>
                <TableCell className="py-3 px-4">
                  <div className="flex items-center justify-end gap-3">
                    {/* Mini progress bar */}
                    <div className="flex items-center gap-1.5 w-24">
                      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${t.porcentajeAvance}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground w-6 text-right">
                        {t.porcentajeAvance}%
                      </span>
                    </div>

                    {/* Action buttons */}
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onSelectTarea(t)}
                        title="Ver detalle"
                        className="rounded-lg text-muted-foreground hover:text-foreground"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>

                      {isEnProceso && onFinalizarDirecto ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => onFinalizarDirecto(t.habitacionId)}
                          title="Marcar como finalizada"
                          className="rounded-lg text-emerald-600 dark:text-emerald-400 hover:text-white hover:bg-emerald-600 dark:hover:bg-emerald-600"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => onSelectTarea(t)}
                          title="Iniciar o asignar"
                          className="rounded-lg text-blue-600 dark:text-blue-400 hover:text-white hover:bg-blue-600 dark:hover:bg-blue-600"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="rounded-lg text-muted-foreground hover:text-foreground"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
