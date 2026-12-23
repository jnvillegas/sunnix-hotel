'use client';

import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Banknote,
  FileText,
  User,
  BedDouble,
} from 'lucide-react';
import type { MovimientoFinancieroItem } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface IngresosEgresosTableProps {
  movimientos: MovimientoFinancieroItem[];
}

export function IngresosEgresosTable({ movimientos }: IngresosEgresosTableProps) {
  const formatMonto = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getMedioPagoIcon = (medio: string) => {
    switch (medio) {
      case 'Efectivo':
        return <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'Tarjeta':
        return <CreditCard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      default:
        return <Banknote className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  const getCategoriaBadge = (cat: string, label: string) => {
    switch (cat) {
      case 'ESTADIAS':
        return (
          <Badge
            variant="outline"
            className="h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
          >
            {label}
          </Badge>
        );
      case 'BAR_ROOM_SERVICE':
        return (
          <Badge
            variant="outline"
            className="h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
          >
            {label}
          </Badge>
        );
      case 'INSUMOS':
        return (
          <Badge
            variant="outline"
            className="h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25"
          >
            {label}
          </Badge>
        );
      case 'MANTENIMIENTO':
        return (
          <Badge
            variant="outline"
            className="h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/25"
          >
            {label}
          </Badge>
        );
      case 'RETIRO_CAJA':
        return (
          <Badge
            variant="outline"
            className="h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
          >
            {label}
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold bg-muted text-muted-foreground border-border"
          >
            {label}
          </Badge>
        );
    }
  };

  if (movimientos.length === 0) {
    return (
      <Card className="rounded-2xl border border-border ring-0 p-12 gap-0 text-center flex flex-col items-center justify-center shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground mb-3">
          <FileText className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-foreground">
          No se encontraron movimientos
        </h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          No hay registros que coincidan con los filtros seleccionados o el término de búsqueda ingresado.
        </p>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border border-border ring-0 py-0 gap-0 overflow-hidden shadow-sm">
      <Table className="text-xs text-foreground">
        <TableHeader className="bg-muted/50 [&_tr]:border-border">
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Fecha / Hora
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Tipo
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Categoría
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Concepto & Vinculación
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Comprobante
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Medio de Pago
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Operador
            </TableHead>
            <TableHead className="h-auto px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Monto
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border font-sans">
          {movimientos.map((m) => {
            const isIngreso = m.tipo === 'INGRESO';

            return (
              <TableRow
                key={m.id}
                className="border-border hover:bg-muted/40 transition-colors"
              >
                {/* Fecha y hora */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap">
                  <div className="font-mono text-foreground text-xs font-medium">
                    {m.fechaStr}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    {m.horaStr} hs
                  </div>
                </TableCell>

                {/* Tipo */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap">
                  {isIngreso ? (
                    <Badge
                      variant="outline"
                      className="h-auto rounded-lg px-2.5 py-1 text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                    >
                      <ArrowDownLeft className="w-3 h-3" />
                      INGRESO
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="h-auto rounded-lg px-2.5 py-1 text-[11px] font-bold bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
                    >
                      <ArrowUpRight className="w-3 h-3" />
                      EGRESO
                    </Badge>
                  )}
                </TableCell>

                {/* Categoría */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap">
                  {getCategoriaBadge(m.categoria, m.categoriaNombre)}
                </TableCell>

                {/* Concepto y Suite */}
                <TableCell className="px-4 py-3.5 whitespace-normal">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {m.concepto}
                    </span>
                    {m.habitacionNumero && (
                      <Badge
                        variant="outline"
                        className="h-auto rounded px-1.5 py-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25 text-[10px] font-bold shrink-0"
                      >
                        <BedDouble className="w-2.5 h-2.5" />
                        Suite {m.habitacionNumero}
                      </Badge>
                    )}
                  </div>
                </TableCell>

                {/* Comprobante */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap">
                  <span className="font-mono text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">
                    {m.comprobanteNumero || 'S/C'}
                  </span>
                </TableCell>

                {/* Medio de pago */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 text-foreground font-medium">
                    {getMedioPagoIcon(m.medioPago)}
                    <span>{m.medioPago}</span>
                  </div>
                </TableCell>

                {/* Operador */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3 h-3 text-muted-foreground/70" />
                    <span>{m.usuarioNombre}</span>
                  </div>
                </TableCell>

                {/* Monto */}
                <TableCell className="px-4 py-3.5 whitespace-nowrap text-right">
                  <span
                    className={`text-sm font-extrabold font-mono tracking-tight ${
                      isIngreso
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {isIngreso ? '+ ' : '- '}
                    {formatMonto(m.monto)}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
