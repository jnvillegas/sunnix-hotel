'use client';

import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Minus,
  Calendar,
  User,
  FileText,
  CreditCard,
  Banknote,
  Pencil,
  Trash2,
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

export type FiltroTipoMovimiento = 'TODOS' | 'INGRESO' | 'EGRESO';

interface MovimientosTableProps {
  movimientos: MovimientoCajaItem[];
  aperturaHora: string;
  responsableNombre: string;
  observaciones: string;
  turnoNombre: string;
  cajaAbierta?: boolean;
  filtroTipo: FiltroTipoMovimiento;
  onFiltroTipoChange: (filtro: FiltroTipoMovimiento) => void;
  canEditMovements?: boolean;
  canDeleteMovements?: boolean;
  onOpenIngresoModal: () => void;
  onOpenEgresoModal: () => void;
  onEditMovimiento?: (mov: MovimientoCajaItem) => void;
  onDeleteMovimiento?: (mov: MovimientoCajaItem) => void;
}

export function MovimientosTable({
  movimientos,
  aperturaHora,
  responsableNombre,
  observaciones,
  turnoNombre,
  cajaAbierta = true,
  filtroTipo,
  onFiltroTipoChange,
  canEditMovements = false,
  canDeleteMovements = false,
  onOpenIngresoModal,
  onOpenEgresoModal,
  onEditMovimiento,
  onDeleteMovimiento,
}: MovimientosTableProps) {
  const ingresosCount = movimientos.filter((m) => m.tipo === 'INGRESO').length;
  const egresosCount = movimientos.filter((m) => m.tipo === 'EGRESO').length;

  const filteredMovimientos =
    filtroTipo === 'TODOS'
      ? movimientos
      : movimientos.filter((m) => m.tipo === filtroTipo);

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
            disabled={!cajaAbierta}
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
            disabled={!cajaAbierta}
            onClick={onOpenEgresoModal}
            className="h-8 gap-1.5 px-3 rounded-xl bg-red-500/10 border-red-500/25 hover:bg-red-500/20 text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-xs font-semibold cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
            <span>Registrar egreso</span>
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

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar movimientos por tipo">
        <Button
          type="button"
          size="xs"
          variant={filtroTipo === 'TODOS' ? 'default' : 'outline'}
          aria-pressed={filtroTipo === 'TODOS'}
          onClick={() => onFiltroTipoChange('TODOS')}
          className="rounded-full text-[11px] font-semibold px-3 cursor-pointer"
        >
          Todos ({movimientos.length})
        </Button>
        <Button
          type="button"
          size="xs"
          variant={filtroTipo === 'INGRESO' ? 'default' : 'outline'}
          aria-pressed={filtroTipo === 'INGRESO'}
          onClick={() => onFiltroTipoChange('INGRESO')}
          className={`rounded-full text-[11px] font-semibold px-3 cursor-pointer ${
            filtroTipo === 'INGRESO'
              ? 'bg-emerald-600 hover:bg-emerald-600/90 text-white border-emerald-600'
              : 'text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10'
          }`}
        >
          Ingresos ({ingresosCount})
        </Button>
        <Button
          type="button"
          size="xs"
          variant={filtroTipo === 'EGRESO' ? 'default' : 'outline'}
          aria-pressed={filtroTipo === 'EGRESO'}
          onClick={() => onFiltroTipoChange('EGRESO')}
          className={`rounded-full text-[11px] font-semibold px-3 cursor-pointer ${
            filtroTipo === 'EGRESO'
              ? 'bg-red-600 hover:bg-red-600/90 text-white border-red-600'
              : 'text-red-700 dark:text-red-400 border-red-500/30 hover:bg-red-500/10'
          }`}
        >
          Egresos ({egresosCount})
        </Button>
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
          {filteredMovimientos.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={8}
                className="py-8 px-4 text-center text-xs text-muted-foreground"
              >
                {filtroTipo === 'TODOS'
                  ? 'No hay movimientos registrados en este turno.'
                  : `No hay ${filtroTipo === 'INGRESO' ? 'ingresos' : 'egresos'} registrados en este turno.`}
              </TableCell>
            </TableRow>
          ) : (
            filteredMovimientos.map((mov) => {
              const isIngreso = mov.tipo === 'INGRESO';
              const canEditRow = canEditMovements && Boolean(mov.esManual);
              const canDeleteRow = canDeleteMovements && Boolean(mov.esManual);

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
                    <div>{mov.concepto}</div>
                    {mov.observaciones && (
                      <div className="text-[11px] text-muted-foreground font-normal">
                        {mov.observaciones}
                      </div>
                    )}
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
                    {canEditRow || canDeleteRow ? (
                      <div className="inline-flex items-center justify-center gap-1">
                        {canEditRow && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Editar movimiento ${mov.concepto}`}
                            title="Editar movimiento"
                            onClick={() => onEditMovimiento?.(mov)}
                            className="text-muted-foreground hover:text-primary cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {canDeleteRow && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Eliminar movimiento ${mov.concepto}`}
                            title="Eliminar movimiento"
                            onClick={() => onDeleteMovimiento?.(mov)}
                            className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span
                        className="text-muted-foreground/60 select-none"
                        title={
                          mov.esManual
                            ? 'Solo se pueden modificar movimientos manuales en una caja abierta'
                            : 'Cobro de estadía (no editable)'
                        }
                      >
                        —
                      </span>
                    )}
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
