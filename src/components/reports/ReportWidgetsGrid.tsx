'use client';

import React from 'react';
import {
  BedDouble,
  Clock,
  Receipt,
  Sparkles,
  CreditCard,
  FileSpreadsheet,
  TrendingDown,
  ChevronDown,
} from 'lucide-react';
import type { ReportesGerencialesResponse } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ReportWidgetsGridProps {
  data: ReportesGerencialesResponse;
}

export function ReportWidgetsGrid({ data }: ReportWidgetsGridProps) {
  const {
    ocupacionDiaria,
    ingresosPorTurno,
    ingresosPorConcepto,
    tiempoPromedioLimpieza,
    metodosPago,
    detalleHabitaciones,
    resumenComparativo,
  } = data;

  // Cálculos para gráfico de línea SVG de Ocupación
  // Ancho: 500, Alto: 120
  const maxPerc = 100;
  const points = ocupacionDiaria.map((p, index) => {
    const x =
      ocupacionDiaria.length === 1
        ? 260
        : 30 + index * (460 / (ocupacionDiaria.length - 1));
    const y = 110 - (p.porcentaje / maxPerc) * 85;
    return { x, y, ...p };
  });

  const pathD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1].x} 115 L ${points[0].x} 115 Z`
      : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Widget 1: Ocupación de habitaciones (Curva de línea) */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <BedDouble className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Ocupación de habitaciones
            </CardTitle>
          </div>
          <Badge
            variant="secondary"
            className="gap-1 text-[11px] font-normal text-muted-foreground px-2 py-1 h-auto rounded-lg border border-border"
          >
            <span>Por día</span>
            <ChevronDown className="w-3 h-3 text-muted-foreground" />
          </Badge>
        </CardHeader>

        {/* Line Chart SVG */}
        <CardContent className="p-0 pt-4">
          <div className="relative w-full h-36">
            <svg viewBox="0 0 500 130" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="ocupacionAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="30" y1="25" x2="490" y2="25" className="stroke-border" strokeDasharray="3 3" />
              <line x1="30" y1="55" x2="490" y2="55" className="stroke-border" strokeDasharray="3 3" />
              <line x1="30" y1="85" x2="490" y2="85" className="stroke-border" strokeDasharray="3 3" />
              <line x1="30" y1="115" x2="490" y2="115" className="stroke-border" />

              {/* Y Axis Labels */}
              <text x="5" y="28" className="fill-muted-foreground" fontSize="9" fontFamily="monospace">100%</text>
              <text x="5" y="58" className="fill-muted-foreground" fontSize="9" fontFamily="monospace">75%</text>
              <text x="5" y="88" className="fill-muted-foreground" fontSize="9" fontFamily="monospace">50%</text>
              <text x="5" y="118" className="fill-muted-foreground" fontSize="9" fontFamily="monospace">0%</text>

              {/* Filled Area & Line Curve */}
              {points.length > 0 ? (
                <>
                  <path d={areaD} fill="url(#ocupacionAreaGrad)" />
                  <path
                    d={pathD}
                    fill="none"
                    className="stroke-sky-600 dark:stroke-sky-400"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <text
                  x="260"
                  y="74"
                  textAnchor="middle"
                  className="fill-muted-foreground"
                  fontSize="11"
                  fontFamily="sans-serif"
                >
                  Sin datos de ocupación para el período seleccionado
                </text>
              )}

              {/* Points */}
              {points.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="4"
                    className="fill-card stroke-sky-600 dark:stroke-sky-400"
                    strokeWidth="2"
                  />
                  <text
                    x={p.x}
                    y="128"
                    className="fill-muted-foreground"
                    fontSize="9"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    {p.dia}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </CardContent>
      </Card>

      {/* Widget 2: Ingresos por turno (Barras verticales) */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Ingresos por turno
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-0 pt-6 grid grid-cols-3 gap-4 text-center items-end h-40">
          {(() => {
            const maxMonto = Math.max(
              ...ingresosPorTurno.map((item) => item.monto),
              1
            );
            return ingresosPorTurno.map((t) => {
              const barHeightPct = Math.round((t.monto / maxMonto) * 100);

              return (
                <div key={t.turnoNombre} className="flex flex-col items-center justify-end h-full">
                  <span className="text-xs font-bold font-mono text-foreground mb-2">
                    $ {t.monto.toLocaleString('es-AR')}
                  </span>
                  <div className="w-full max-w-[64px] bg-muted rounded-xl overflow-hidden h-28 flex items-end">
                    <div
                      className="w-full rounded-xl transition-all duration-500"
                      style={{
                        height: `${barHeightPct}%`,
                        backgroundColor: t.color,
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-foreground mt-2 block">
                    {t.turnoNombre}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono block">
                    {t.horario}
                  </span>
                </div>
              );
            });
          })()}
        </CardContent>
      </Card>

      {/* Widget 3: Ingresos por concepto (Donut Chart) */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Ingresos por concepto
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-0 pt-4 flex flex-col sm:flex-row items-center justify-between gap-6">
          {/* Donut SVG */}
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="38" fill="none" className="stroke-muted" strokeWidth="14" />
              {/* Dynamic Segments */}
              {(() => {
                const circumference = 2 * Math.PI * 38;
                let offset = 0;
                return ingresosPorConcepto.map((item) => {
                  const segmentLength = (item.porcentaje / 100) * circumference;
                  const currentOffset = offset;
                  offset += segmentLength;
                  return (
                    <circle
                      key={item.concepto}
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke={item.color}
                      strokeWidth="14"
                      strokeDasharray={`${segmentLength} ${circumference}`}
                      strokeDashoffset={-currentOffset}
                    />
                  );
                });
              })()}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
              <span className="text-xs font-bold font-mono text-foreground leading-tight">
                $ {data.kpis.ingresos.valor.toLocaleString('es-AR')}
              </span>
              <span className="text-[10px] text-muted-foreground uppercase">Total</span>
            </div>
          </div>

          {/* Legend Items */}
          <div className="space-y-1.5 flex-1 w-full text-xs font-sans">
            {ingresosPorConcepto.map((item) => (
              <div key={item.concepto} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-foreground/85 text-xs">{item.concepto}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="text-muted-foreground">{item.porcentaje}%</span>
                  <span className="font-semibold text-foreground">$ {item.monto.toLocaleString('es-AR')}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Widget 4: Tiempo promedio de limpieza */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Tiempo promedio de limpieza
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-0 pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          {/* Main Stat */}
          <div className="space-y-1">
            <p className="text-3xl font-black font-mono text-foreground">
              {tiempoPromedioLimpieza.promedioMinutos} min
            </p>
            <p className="text-xs text-muted-foreground">Promedio general</p>
            <p className="text-[11px] font-mono font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{tiempoPromedioLimpieza.variacionPorcentaje}% vs. mes anterior</span>
            </p>
          </div>

          {/* Category Bars */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 flex-1 text-center items-end h-28">
            {tiempoPromedioLimpieza.porCategoria.map((cat) => (
              <div key={cat.categoria} className="flex flex-col items-center justify-end h-full">
                <span className="text-xs font-bold font-mono text-foreground mb-1.5">
                  {cat.minutos} min
                </span>
                <div className="w-full max-w-[42px] bg-muted rounded-lg overflow-hidden h-20 flex items-end">
                  <div
                    className="w-full bg-sky-600 dark:bg-sky-400 rounded-lg transition-all"
                    style={{ height: `${(cat.minutos / 20) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground mt-2 truncate w-full">
                  {cat.categoria}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Widget 5: Métodos de pago (Barras de progreso horizontal) */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between lg:col-span-2">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Métodos de pago
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-0 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {metodosPago.map((m, idx) => {
            const barColors = [
              'bg-emerald-600 dark:bg-emerald-500',
              'bg-blue-600 dark:bg-blue-500',
            ];
            return (
              <div key={m.metodo} className="space-y-1.5 text-xs font-sans">
                <div className="flex items-center justify-between">
                  <span className="text-foreground/85 text-xs">{m.metodo}</span>
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-muted-foreground">{m.porcentaje}%</span>
                    <span className="font-semibold text-foreground">$ {m.monto.toLocaleString('es-AR')}</span>
                  </div>
                </div>
                <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${barColors[idx % barColors.length]}`} style={{ width: `${m.porcentaje}%` }} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Widget 7: Detalle de ingresos por habitación (Tabla) */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <BedDouble className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Detalle de ingresos por habitación
            </CardTitle>
          </div>
          <span className="text-xs font-semibold text-primary hover:text-primary/80 cursor-pointer">
            Ver todas
          </span>
        </CardHeader>

        <CardContent className="p-0 pt-3">
          <Table className="text-xs font-sans">
            <TableHeader>
              <TableRow className="border-b border-border hover:bg-transparent">
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium">Habitación</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium">Categoría</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium text-center">Cantidad</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium">Tiempo prom.</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium text-right">Ingreso total</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium text-right">% Ocupación</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-xs text-foreground/85">
              {detalleHabitaciones.map((h) => (
                <TableRow key={h.numero} className="border-b border-border/60 hover:bg-muted/50">
                  <TableCell className="py-2.5 px-2 font-bold text-foreground">{h.numero}</TableCell>
                  <TableCell className="py-2.5 px-2 text-muted-foreground font-sans">{h.categoria}</TableCell>
                  <TableCell className="py-2.5 px-2 text-center text-foreground/85">{h.cantidadEstadias}</TableCell>
                  <TableCell className="py-2.5 px-2 text-muted-foreground">{h.tiempoPromedioStr}</TableCell>
                  <TableCell className="py-2.5 px-2 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                    $ {h.ingresoTotal.toLocaleString('es-AR')}
                  </TableCell>
                  <TableCell className="py-2.5 px-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-[11px] font-bold text-foreground">{h.porcentajeOcupacion}%</span>
                      <div className="w-12 bg-muted h-1.5 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full" style={{ width: `${h.porcentajeOcupacion}%` }} />
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Widget 8: Resumen del período (Tabla Comparativa) */}
      <Card className="p-5 rounded-2xl border border-border ring-0 shadow-sm gap-0 flex flex-col justify-between">
        <CardHeader className="p-0 pb-3 border-b border-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">
              Resumen del período
            </CardTitle>
          </div>
          <span className="text-xs font-semibold text-primary hover:text-primary/80 cursor-pointer">
            Comparar períodos
          </span>
        </CardHeader>

        <CardContent className="p-0 pt-3">
          <Table className="text-xs font-sans">
            <TableHeader>
              <TableRow className="border-b border-border hover:bg-transparent">
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium">Indicador</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium text-right">Actual</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium text-right">Mes anterior</TableHead>
                <TableHead className="h-8 px-2 text-[11px] text-muted-foreground font-medium text-right">Variación</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-xs text-foreground/85">
              {resumenComparativo.map((r) => (
                <TableRow key={r.indicador} className="border-b border-border/60 hover:bg-muted/50">
                  <TableCell className="py-2.5 px-2 font-medium font-sans text-foreground">{r.indicador}</TableCell>
                  <TableCell className="py-2.5 px-2 text-right font-semibold text-foreground">{r.actualStr}</TableCell>
                  <TableCell className="py-2.5 px-2 text-right text-muted-foreground">{r.mesAnteriorStr}</TableCell>
                  <TableCell className="py-2.5 px-2 text-right">
                    <Badge
                      variant="outline"
                      className="font-mono font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                    >
                      {r.variacionStr}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
