'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle,
  CircleAlert,
  Coins,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import type { CierreCajaAuditoriaRow, LogAuditoriaConUsuario } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface AuditoriaViewProps {
  cajas: CierreCajaAuditoriaRow[];
  logs: LogAuditoriaConUsuario[];
  adminNombre: string;
}

export function AuditoriaView({ cajas, logs, adminNombre }: AuditoriaViewProps) {
  const [activeTab, setActiveTab] = useState<'cajas' | 'logs'>('cajas');
  const [logFilterAction, setLogFilterAction] = useState<string>('TODAS');
  const [logSearchQuery, setLogSearchQuery] = useState<string>('');
  const [selectedLogDetail, setSelectedLogDetail] = useState<LogAuditoriaConUsuario | null>(null);

  // KPIs de Cajas
  const totalCierres = cajas.filter((c) => c.estado === 'CERRADA').length;
  const cierresConDiscrepancia = cajas.filter(
    (c) => c.estado === 'CERRADA' && (c.diferencia_efectivo || 0) !== 0
  ).length;

  const sumaDiferencias = cajas.reduce(
    (sum, c) => sum + (c.diferencia_efectivo || 0),
    0
  );

  // Filtrado de logs
  const logsFiltrados = logs.filter((log) => {
    const matchesAction =
      logFilterAction === 'TODAS' || log.accion === logFilterAction;

    const query = logSearchQuery.toLowerCase();
    const matchesSearch =
      !query ||
      log.accion.toLowerCase().includes(query) ||
      log.tabla_afectada.toLowerCase().includes(query) ||
      (log.usuario_nombre && log.usuario_nombre.toLowerCase().includes(query)) ||
      (log.registro_id && log.registro_id.toLowerCase().includes(query)) ||
      JSON.stringify(log.detalles || {}).toLowerCase().includes(query);

    return matchesAction && matchesSearch;
  });

  const uniqueActions = Array.from(new Set(logs.map((l) => l.accion)));

  return (
    <div className="space-y-6">
      {/* Header Command Center */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Volver al Rack"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <h1 className="text-lg font-bold font-mono uppercase tracking-wider text-foreground">
                Módulo de Auditoría y Seguridad Financiera
              </h1>
            </div>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              Control gerencial de cierres de caja [CAJA-03/05] y bitácora de eventos inmutables
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[11px] font-mono text-muted-foreground block">
              Auditor: {adminNombre}
            </span>
            <Badge className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400 font-bold uppercase mt-0.5">
              Acceso Exclusivo ADMIN
            </Badge>
          </div>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border border-border py-0">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">
                Total Cierres de Turno
              </p>
              <p className="text-2xl font-mono font-bold text-foreground mt-1">
                {totalCierres}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted border border-border text-muted-foreground">
              <History className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border py-0">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">
                Cierres con Discrepancia
              </p>
              <p className="text-2xl font-mono font-bold text-amber-700 dark:text-amber-400 mt-1">
                {cierresConDiscrepancia}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400">
              <CircleAlert className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border py-0">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">
                Neto Discrepancias Caja
              </p>
              <p
                className={`text-2xl font-mono font-bold mt-1 ${
                  sumaDiferencias < 0
                    ? 'text-red-700 dark:text-red-400'
                    : sumaDiferencias > 0
                    ? 'text-cyan-700 dark:text-cyan-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {sumaDiferencias === 0
                  ? '$0'
                  : `${sumaDiferencias > 0 ? '+' : ''}$${sumaDiferencias.toLocaleString('es-AR')}`}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted border border-border text-muted-foreground">
              {sumaDiferencias < 0 ? (
                <TrendingDown className="w-5 h-5 text-red-700 dark:text-red-400" />
              ) : (
                <TrendingUp className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Navigation & Content */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'cajas' | 'logs')}
        className="space-y-4"
      >
        <TabsList variant="line" className="w-full max-w-full overflow-x-auto justify-start border-b border-border rounded-none p-0 h-auto gap-2">
          <TabsTrigger
            value="cajas"
            className="flex items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none whitespace-nowrap cursor-pointer data-active:text-amber-700 dark:data-active:text-amber-400 data-active:bg-amber-500/10 after:bg-amber-500"
          >
            <Coins className="w-4 h-4" />
            <span>Historial de Arqueos y Cierres ({cajas.length})</span>
          </TabsTrigger>

          <TabsTrigger
            value="logs"
            className="flex items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider rounded-none whitespace-nowrap cursor-pointer data-active:text-amber-700 dark:data-active:text-amber-400 data-active:bg-amber-500/10 after:bg-amber-500"
          >
            <FileText className="w-4 h-4" />
            <span>Bitácora de Auditoría Logs ({logs.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: HISTORIAL DE ARQUEOS Y CIERRES DE CAJA */}
        <TabsContent value="cajas">
          <Card className="border border-border overflow-hidden shadow-xl py-0">
            <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                  Detalle Histórico de Turnos y Diferencias de Efectivo
                </h2>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Cálculo en backend: Declarado - Sistema
              </span>
            </div>

            <Table className="text-xs font-mono">
              <TableHeader className="bg-muted/50 uppercase tracking-wider text-[11px]">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="py-3 px-4 h-auto text-muted-foreground">Apertura / Cierre</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-muted-foreground">Cajero / Operador</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-right text-muted-foreground">Monto Inicial</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-right text-muted-foreground">Efectivo Sistema</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-right text-muted-foreground">Efectivo Declarado</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-right text-muted-foreground">Diferencia</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-center text-muted-foreground">Pase de Posta</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-center text-muted-foreground">Estado</TableHead>
                  <TableHead className="py-3 px-4 h-auto text-muted-foreground">Observaciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cajas.map((caja) => {
                  const dif = caja.diferencia_efectivo;
                  const tieneDiferencia = dif !== null && dif !== 0;
                  const esFaltante = tieneDiferencia && (dif || 0) < 0;

                  const horaApertura = new Date(caja.fecha_apertura).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  const horaCierre = caja.fecha_cierre
                    ? new Date(caja.fecha_cierre).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'En curso';

                  return (
                    <TableRow
                      key={caja.id}
                      className={`border-border ${esFaltante ? 'bg-red-500/5 hover:bg-red-500/10' : ''}`}
                    >
                      <TableCell className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="text-foreground">{horaCierre}</span>
                          <span className="text-[10px] text-muted-foreground">
                            Apertura: {horaApertura}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="font-semibold text-foreground">
                            {caja.cajero_nombre}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-3 px-4 text-right text-muted-foreground">
                        ${caja.monto_inicial.toLocaleString('es-AR')}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-right font-medium text-foreground/80">
                        {caja.total_sistema_efectivo !== null
                          ? `$${caja.total_sistema_efectivo.toLocaleString('es-AR')}`
                          : '--'}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-right font-semibold text-foreground">
                        {caja.monto_declarado_efectivo !== null
                          ? `$${caja.monto_declarado_efectivo.toLocaleString('es-AR')}`
                          : '--'}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-right">
                        {dif === null ? (
                          <span className="text-muted-foreground/60">--</span>
                        ) : dif === 0 ? (
                          <Badge className="rounded px-2 py-0.5 h-auto text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25">
                            <CheckCircle className="w-3 h-3" />
                            $0 (Exacto)
                          </Badge>
                        ) : esFaltante ? (
                          <Badge className="rounded px-2.5 py-0.5 h-auto text-[11px] font-bold bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25">
                            <TrendingDown className="w-3 h-3" />
                            -${Math.abs(dif).toLocaleString('es-AR')} (FALTANTE)
                          </Badge>
                        ) : (
                          <Badge className="rounded px-2.5 py-0.5 h-auto text-[11px] font-bold bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25">
                            <TrendingUp className="w-3 h-3" />
                            +${dif.toLocaleString('es-AR')} (Sobrante)
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-center">
                        {caja.pase_posta && caja.pase_posta.length > 0 ? (
                          <Badge
                            title={caja.pase_posta
                              .map((p) => `Hab. ${p.habitacion_numero} ($${p.saldo_pendiente.toLocaleString('es-AR')})`)
                              .join(', ')}
                            className="rounded px-2 py-0.5 h-auto text-[10px] font-mono font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
                          >
                            {caja.pase_posta.length} hab.
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground/60 text-[10px]">Sin traspaso</span>
                        )}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-center">
                        {caja.estado === 'CERRADA' ? (
                          <Badge
                            variant="secondary"
                            className="rounded px-2 py-0.5 h-auto text-[10px] font-mono font-bold uppercase tracking-wider"
                          >
                            {caja.estado}
                          </Badge>
                        ) : (
                          <Badge className="rounded px-2 py-0.5 h-auto text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 animate-pulse">
                            {caja.estado}
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs text-muted-foreground max-w-xs truncate">
                        {caja.observaciones || '--'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* TAB 2: BITÁCORA DE AUDITORÍA (LOGS INMUTABLES) */}
        <TabsContent value="logs">
          <Card className="border border-border overflow-hidden shadow-xl py-0">
            <CardContent className="p-4 space-y-4">
              {/* Filters Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-border">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="text"
                    placeholder="Buscar por acción, registro o detalles..."
                    value={logSearchQuery}
                    onChange={(e) => setLogSearchQuery(e.target.value)}
                    className="h-8 pl-9 pr-8 text-xs font-mono bg-background"
                  />
                  {logSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setLogSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                  <select
                    value={logFilterAction}
                    onChange={(e) => setLogFilterAction(e.target.value)}
                    className="h-8 bg-background border border-input rounded-lg px-2.5 py-1 text-xs font-mono text-foreground focus:outline-none focus:border-ring"
                  >
                    <option value="TODAS">Todas las Acciones</option>
                    {uniqueActions.map((act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Table */}
              <Table className="text-xs font-mono">
                <TableHeader className="bg-muted/50 uppercase tracking-wider text-[11px]">
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="py-2.5 px-3 h-auto text-muted-foreground">Timestamp</TableHead>
                    <TableHead className="py-2.5 px-3 h-auto text-muted-foreground">Usuario</TableHead>
                    <TableHead className="py-2.5 px-3 h-auto text-muted-foreground">Acción Registrada</TableHead>
                    <TableHead className="py-2.5 px-3 h-auto text-muted-foreground">Tabla Afectada</TableHead>
                    <TableHead className="py-2.5 px-3 h-auto text-muted-foreground">Registro ID</TableHead>
                    <TableHead className="py-2.5 px-3 h-auto text-center text-muted-foreground">Detalles</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logsFiltrados.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                        No se encontraron registros de auditoría coincidentes.
                      </TableCell>
                    </TableRow>
                  ) : (
                    logsFiltrados.map((log) => {
                      const timestamp = new Date(log.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      });

                      const esAlertaCritica =
                        log.accion.includes('DISCREPANCIA') ||
                        log.accion.includes('ANULACION') ||
                        log.accion.includes('CANCELADA');

                      return (
                        <TableRow key={log.id} className="border-border">
                          <TableCell className="py-2.5 px-3 text-muted-foreground">
                            {timestamp}
                          </TableCell>

                          <TableCell className="py-2.5 px-3 text-foreground">
                            {log.usuario_nombre || '--'}
                          </TableCell>

                          <TableCell className="py-2.5 px-3">
                            {esAlertaCritica ? (
                              <Badge className="rounded px-2 py-0.5 h-auto text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25">
                                {log.accion}
                              </Badge>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="rounded px-2 py-0.5 h-auto text-[10px] font-bold uppercase tracking-wider"
                              >
                                {log.accion}
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell className="py-2.5 px-3 text-muted-foreground">
                            {log.tabla_afectada}
                          </TableCell>

                          <TableCell className="py-2.5 px-3 text-muted-foreground/70">
                            {log.registro_id || '--'}
                          </TableCell>

                          <TableCell className="py-2.5 px-3 text-center">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => setSelectedLogDetail(log)}
                              className="font-mono text-[11px] cursor-pointer"
                            >
                              Inspeccionar JSON
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal Visor de JSON de Log */}
      <Dialog
        open={!!selectedLogDetail}
        onOpenChange={(open) => {
          if (!open) setSelectedLogDetail(null);
        }}
      >
        <DialogContent className="sm:max-w-xl p-6 gap-4">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <DialogTitle className="font-mono font-bold text-sm text-foreground uppercase">
                Detalles del Log: {selectedLogDetail?.accion}
              </DialogTitle>
            </div>
          </DialogHeader>

          {selectedLogDetail && (
            <>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between text-muted-foreground">
                  <span>Registro ID:</span>
                  <span className="text-foreground">{selectedLogDetail.registro_id || '--'}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Timestamp:</span>
                  <span className="text-foreground">{selectedLogDetail.created_at}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tabla:</span>
                  <span className="text-foreground">{selectedLogDetail.tabla_afectada}</span>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-mono text-muted-foreground mb-1">
                  Payload JSON Inmutable:
                </p>
                <pre className="p-3 bg-muted/60 border border-border rounded-lg text-emerald-700 dark:text-emerald-400 text-xs font-mono overflow-x-auto max-h-64">
                  {JSON.stringify(selectedLogDetail.detalles, null, 2)}
                </pre>
              </div>
            </>
          )}

          <DialogFooter className="bg-transparent border-t-0 mx-0 mb-0 p-0 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSelectedLogDetail(null)}
              className="font-mono text-xs uppercase cursor-pointer"
            >
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
