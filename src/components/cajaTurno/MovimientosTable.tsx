'use client';

import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Minus,
  MoreHorizontal,
  Calendar,
  User,
  FileText,
  CreditCard,
  Banknote,
} from 'lucide-react';
import type { MovimientoCajaItem } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

interface MovimientosTableProps {
  movimientos: MovimientoCajaItem[];
  aperturaHora: string;
  responsableNombre: string;
  observaciones: string;
  turnoNombre: string;
  cajaAbierta?: boolean;
  onOpenIngresoModal: () => void;
  onOpenEgresoModal: () => void;
}

export function MovimientosTable({
  movimientos,
  aperturaHora,
  responsableNombre,
  observaciones,
  turnoNombre,
  cajaAbierta = true,
  onOpenIngresoModal,
  onOpenEgresoModal,
}: MovimientosTableProps) {
  return (
    <Card className="rounded-2xl border border-border ring-0 bg-card p-5 shadow-sm gap-4">
      {/* Header and Quick Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <h3 className="text-base font-bold text-card-foreground tracking-tight">
            Detalle del {turnoNombre.toLowerCase()}
          </h3>
          <Badge
            variant="outline"
            className={`text-[11px] font-semibold gap-1 ${
              cajaAbierta
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                : 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25'
            }`}
          >
            <ArrowDownLeft className="w-3 h-3" />
            <span>{cajaAbierta ? 'Caja abierta' : 'Caja cerrada'}</span>
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenIngresoModal}
            className="h-8 gap-1.5 px-3 rounded-xl bg-emerald-500/10 border-emerald-500/25 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar ingreso</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenEgresoModal}
            className="h-8 gap-1.5 px-3 rounded-xl bg-red-500/10 border-red-500/25 hover:bg-red-500/20 text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-xs font-semibold cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
            <span>Registrar egreso</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Info Strip */}
      <div className="flex flex-wrap items-center gap-6 py-2.5 px-3.5 rounded-xl bg-muted/50 border border-border text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Apertura:</span>
          <span className="font-mono text-foreground font-medium">{aperturaHora}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Responsable:</span>
          <span className="text-foreground font-medium">{responsableNombre}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Observaciones:</span>
          <span className="text-foreground/80 italic">{observaciones || '—'}</span>
        </div>
      </div>

      {/* Transactions Table */}
      <Table className="text-xs">
        <TableHeader className="bg-muted/60 [&_tr]:border-border">
          <TableRow className="hover:bg-transparent">
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Hora
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Tipo
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Concepto
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Habitación
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Medio de pago
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider text-right">
              Importe
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
              Usuario
            </TableHead>
            <TableHead className="py-3 px-3.5 h-auto text-muted-foreground font-semibold uppercase text-[10px] tracking-wider text-center">
              Acciones
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {movimientos.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={8}
                className="py-8 px-4 text-center text-xs text-muted-foreground"
              >
                No hay movimientos registrados en este turno.
              </TableCell>
            </TableRow>
          ) : (
            movimientos.map((mov) => {
              const isIngreso = mov.tipo === 'INGRESO';

              return (
                <TableRow
                  key={mov.id}
                  className="border-border hover:bg-muted/40"
                >
                  <TableCell className="py-3 px-3.5 font-mono text-muted-foreground">
                    {mov.horaStr}
                  </TableCell>

                  {/* Tipo */}
                  <TableCell className="py-3 px-3.5">
                    {isIngreso ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Ingreso</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-semibold">
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        <span>Egreso</span>
                      </span>
                    )}
                  </TableCell>

                  {/* Concepto */}
                  <TableCell className="py-3 px-3.5 font-medium text-foreground">
                    {mov.concepto}
                  </TableCell>

                  {/* Habitación */}
                  <TableCell className="py-3 px-3.5 font-mono text-foreground/80">
                    {mov.habitacionNumero || '—'}
                  </TableCell>

                  {/* Medio de pago */}
                  <TableCell className="py-3 px-3.5">
                    <div className="flex items-center gap-1.5 text-foreground/80">
                      {mov.medioPago === 'Efectivo' && (
                        <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {mov.medioPago === 'Tarjeta' && (
                        <CreditCard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      )}
                      <span>{mov.medioPago}</span>
                    </div>
                  </TableCell>

                  {/* Importe */}
                  <TableCell
                    className={`py-3 px-3.5 font-mono font-bold text-right ${
                      isIngreso
                        ? 'text-foreground'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    $ {mov.importe.toLocaleString('es-AR')}
                  </TableCell>

                  {/* Usuario */}
                  <TableCell className="py-3 px-3.5 text-muted-foreground">
                    {mov.usuarioNombre}
                  </TableCell>

                  {/* Acciones */}
                  <TableCell className="py-3 px-3.5 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
