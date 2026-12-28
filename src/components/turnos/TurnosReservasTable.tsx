'use client';

import React from 'react';
import Image from 'next/image';
import {
  MoreHorizontal,
  Clock,
  Car,
  Phone,
  Play,
  Moon,
} from 'lucide-react';
import type { ReservaTurnoItem } from '@/types';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface TurnosReservasTableProps {
  reservas: ReservaTurnoItem[];
  selectedReservaId?: string;
  onSelectReserva: (r: ReservaTurnoItem) => void;
}

export function TurnosReservasTable({
  reservas,
  selectedReservaId,
  onSelectReserva,
}: TurnosReservasTableProps) {
  return (
    <Card className="rounded-2xl border border-border bg-card ring-0 py-0 overflow-hidden shadow-sm">
      <Table className="text-left text-xs text-card-foreground">
        <TableHeader className="bg-muted/50 border-b border-border">
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="py-3.5 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Suite
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Huésped & Contacto
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Tipo de Turno
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Horario
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Vehículo
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-right text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Tarifa / Seña
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Estado
            </TableHead>
            <TableHead className="py-3.5 px-4 h-auto text-center text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Acciones
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border">
          {reservas.map((res) => {
            const isSelected = selectedReservaId === res.id;
            const isPernocte = res.tipoTurno === 'PERNOCTE';
            const isConfirmada = res.estado === 'CONFIRMADA';
            const isEnCurso = res.estado === 'EN_CURSO';

            return (
              <TableRow
                key={res.id}
                onClick={() => onSelectReserva(res)}
                data-state={isSelected ? 'selected' : undefined}
                className={`cursor-pointer border-border transition-colors ${
                  isSelected
                    ? 'bg-primary/10 border-l-2 border-l-primary hover:bg-primary/15'
                    : 'hover:bg-muted/50'
                }`}
              >
                {/* Suite */}
                <TableCell className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-muted shrink-0 border border-border">
                      <Image
                        src={res.fotoUrl.replace(/([?&])w=\d+/, '$1w=120')}
                        alt={res.habitacionNumero}
                        width={40}
                        height={40}
                        sizes="40px"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="font-extrabold text-foreground text-sm">
                        {res.habitacionNumero}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {res.categoria}
                      </div>
                    </div>
                  </div>
                </TableCell>

                {/* Huésped */}
                <TableCell className="py-3 px-4">
                  <div className="font-semibold text-foreground">
                    {res.huespedNombre}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                    <Phone className="w-3 h-3 text-muted-foreground" />
                    <span>{res.telefono}</span>
                  </div>
                </TableCell>

                {/* Tipo de Turno */}
                <TableCell className="py-3 px-4">
                  {isPernocte ? (
                    <Badge
                      variant="outline"
                      className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25"
                    >
                      <Moon className="w-3 h-3" />
                      <span>Pernocte</span>
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
                    >
                      <Clock className="w-3 h-3" />
                      <span>
                        {res.tipoTurno === 'TURNO_3H' ? 'Turno 3 hs' : 'Turno 2 hs'}
                      </span>
                    </Badge>
                  )}
                </TableCell>

                {/* Horario */}
                <TableCell className="py-3 px-4 font-mono font-medium text-foreground">
                  {res.horarioInicio} - {res.horarioFin}
                </TableCell>

                {/* Vehículo */}
                <TableCell className="py-3 px-4">
                  {res.patenteVehiculo ? (
                    <Badge
                      variant="secondary"
                      className="h-auto rounded px-2 py-0.5 font-mono text-[11px] font-bold bg-secondary text-secondary-foreground border border-border"
                    >
                      <Car className="w-3 h-3 text-muted-foreground" />
                      <span>{res.patenteVehiculo}</span>
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground font-mono">—</span>
                  )}
                </TableCell>

                {/* Tarifa / Seña */}
                <TableCell className="py-3 px-4 text-right">
                  <div className="font-mono font-bold text-foreground">
                    $ {res.montoTotal.toLocaleString('es-AR')}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                    Seña: $ {res.montoSena.toLocaleString('es-AR')}
                  </div>
                </TableCell>

                {/* Estado */}
                <TableCell className="py-3 px-4">
                  {isConfirmada && (
                    <Badge
                      variant="outline"
                      className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                    >
                      Confirmada
                    </Badge>
                  )}
                  {isEnCurso && (
                    <Badge
                      variant="outline"
                      className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
                    >
                      En curso
                    </Badge>
                  )}
                  {res.estado === 'COMPLETADA' && (
                    <Badge
                      variant="outline"
                      className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-muted text-muted-foreground border-border"
                    >
                      Completada
                    </Badge>
                  )}
                  {res.estado === 'CANCELADA' && (
                    <Badge
                      variant="outline"
                      className="h-auto px-2.5 py-1 text-[11px] font-semibold bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25"
                    >
                      Cancelada
                    </Badge>
                  )}
                </TableCell>

                {/* Acciones */}
                <TableCell className="py-3 px-4 text-center">
                  <div
                    className="flex items-center justify-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isConfirmada && (
                      <Link
                        href="/dashboard"
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] transition-colors flex items-center gap-1 shadow-sm"
                      >
                        <Play className="w-3 h-3" />
                        <span>Check-in</span>
                      </Link>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onSelectReserva(res)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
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
