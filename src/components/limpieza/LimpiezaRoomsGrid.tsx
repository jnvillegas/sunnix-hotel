'use client';

import React, { useState } from 'react';
import {
  LayoutGrid,
  List,
  MoreVertical,
  Clock,
  BedDouble,
  Sparkles,
  CheckCircle,
} from 'lucide-react';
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
import type { HabitacionLimpiezaCardData } from '@/types';

interface LimpiezaRoomsGridProps {
  habitaciones: HabitacionLimpiezaCardData[];
  selectedHabitacionId?: string;
  onSelectHabitacion: (hab: HabitacionLimpiezaCardData) => void;
}

export function LimpiezaRoomsGrid({
  habitaciones,
  selectedHabitacionId,
  onSelectHabitacion,
}: LimpiezaRoomsGridProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  return (
    <div className="space-y-3.5">
      {/* Header and View Mode Toggle */}
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
          Estado de habitaciones
        </h2>

        <div className="flex items-center gap-1 bg-muted/60 border border-border p-1 rounded-xl">
          <Button
            type="button"
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className={`h-auto gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
              viewMode === 'grid'
                ? 'shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Vista cuadrícula</span>
          </Button>
          <Button
            type="button"
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={`h-auto gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
              viewMode === 'list'
                ? 'shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Vista lista</span>
          </Button>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {habitaciones.map((hab) => {
            const isSelected = selectedHabitacionId === hab.id;
            const isEnLimpieza = hab.estado === 'LIMPIEZA';
            const isOcupada = hab.estado === 'OCUPADA';
            const isDisponible = hab.estado === 'DISPONIBLE';

            return (
              <Card
                key={hab.id}
                onClick={() => onSelectHabitacion(hab)}
                className={`group py-0 gap-0 rounded-2xl bg-card border ring-0 transition-all duration-200 overflow-hidden cursor-pointer hover:shadow-lg hover:-translate-y-0.5 ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/30 shadow-md'
                    : isEnLimpieza
                    ? 'border-amber-500/40 hover:border-amber-500'
                    : 'border-border hover:border-foreground/25'
                }`}
              >
                {/* Photo with status badge */}
                <div className="relative h-32 w-full overflow-hidden bg-muted">
                  <div
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                    style={{ backgroundImage: `url('${hab.fotoUrl}')` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card/90 via-transparent to-black/25 pointer-events-none" />

                  {/* Status Badge floating on top right */}
                  <div className="absolute top-2.5 right-2.5 z-10">
                    {isDisponible && (
                      <Badge className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-emerald-600/90 text-white border-transparent shadow-md backdrop-blur-sm">
                        Disponible
                      </Badge>
                    )}
                    {isEnLimpieza && (
                      <Badge className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-amber-500/95 text-white border-transparent shadow-md backdrop-blur-sm gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>En limpieza</span>
                      </Badge>
                    )}
                    {isOcupada && (
                      <Badge className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-blue-600/90 text-white border-transparent shadow-md backdrop-blur-sm">
                        Ocupada
                      </Badge>
                    )}
                    {hab.estado === 'MANTENIMIENTO' && (
                      <Badge className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-pink-600/90 text-white border-transparent shadow-md backdrop-blur-sm">
                        Mantenimiento
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-extrabold text-foreground">
                        {hab.numero}
                      </span>
                      <span className="text-xs text-muted-foreground font-medium">
                        {hab.categoria}
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectHabitacion(hab);
                      }}
                      className="text-muted-foreground hover:text-foreground rounded-lg"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Cleaning progress details */}
                  {isEnLimpieza && (
                    <div className="space-y-1.5 pt-1 border-t border-border">
                      <div className="flex items-center justify-between text-[11px] text-foreground">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          <span>Inicio {hab.inicioLimpieza || '11:47'}</span>
                        </span>
                        <span className="text-muted-foreground truncate max-w-[100px]">
                          {hab.personalNombre || 'María López'}
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-300"
                            style={{ width: `${hab.porcentajeAvance || 60}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-primary">
                          {hab.porcentajeAvance || 60}%
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Occupied room departure time */}
                  {isOcupada && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1 border-t border-border">
                      <BedDouble className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Salida {hab.salidaHuesped || '17:30'}</span>
                    </div>
                  )}

                  {/* Available room */}
                  {isDisponible && (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 pt-1 border-t border-border">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Lista para asignación</span>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* List View */
        <Card className="py-0 gap-0 rounded-2xl border border-border ring-0 bg-card overflow-hidden">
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
                  Tarifa base
                </TableHead>
                <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  Personal / Horario
                </TableHead>
                <TableHead className="py-3 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  Avance
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {habitaciones.map((hab) => (
                <TableRow
                  key={hab.id}
                  onClick={() => onSelectHabitacion(hab)}
                  className="border-border hover:bg-muted/50 cursor-pointer transition-colors"
                >
                  <TableCell className="py-3 px-4 font-bold text-foreground">
                    {hab.numero}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    {hab.categoria}
                  </TableCell>
                  <TableCell className="py-3 px-4">
                    <Badge
                      variant="outline"
                      className={`h-auto px-2 py-0.5 text-[10px] font-semibold ${
                        hab.estado === 'DISPONIBLE'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                          : hab.estado === 'LIMPIEZA'
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                          : hab.estado === 'MANTENIMIENTO'
                          ? 'bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/25'
                          : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25'
                      }`}
                    >
                      {hab.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3 px-4 font-mono text-muted-foreground">
                    {hab.tarifaStr}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-foreground">
                    {hab.personalNombre || hab.salidaHuesped || '—'}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    {hab.porcentajeAvance ? `${hab.porcentajeAvance}%` : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
