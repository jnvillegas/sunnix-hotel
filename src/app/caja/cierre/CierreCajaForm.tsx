'use client';

import { useState } from 'react';
import {
  Banknote,
  BedDouble,
  Calculator,
  CircleAlert,
  Clock,
  CreditCard,
  ShieldAlert,
  Lock,
  ArrowLeft,
  CheckCircle2,
  Plus,
  Minus,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { cerrarCajaCiegaAction } from '@/actions/caja';
import type { ConteoDenominacion, PasePostaItem } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

interface CierreCajaFormProps {
  cajaSesionId: string;
  cajeroNombre: string;
  rol: string;
  fechaApertura: string;
  pasePosta?: PasePostaItem[];
}

const DENOMINACIONES = [20000, 10000, 2000, 1000, 500, 200, 100];

export function CierreCajaForm({
  cajaSesionId,
  cajeroNombre,
  rol,
  fechaApertura,
  pasePosta = [],
}: CierreCajaFormProps) {
  // Estado de conteo por denominación
  const [cantidades, setCantidades] = useState<Record<number, number>>({
    20000: 0,
    10000: 0,
    2000: 0,
    1000: 0,
    500: 0,
    200: 0,
    100: 0,
  });

  // Comprobantes digitales y no efectivos
  const [vouchersTarjetas, setVouchersTarjetas] = useState<number>(0);
  const [observaciones, setObservaciones] = useState<string>('');

  // Estados de confirmación y feedback
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modificar cantidad de una denominación
  const updateCantidad = (denom: number, delta: number) => {
    setCantidades((prev) => {
      const current = prev[denom] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [denom]: next };
    });
  };

  const setCantidadDirecta = (denom: number, val: string) => {
    const parsed = parseInt(val, 10);
    setCantidades((prev) => ({
      ...prev,
      [denom]: isNaN(parsed) || parsed < 0 ? 0 : parsed,
    }));
  };

  // Cálculos automáticos de subtotales
  const totalBilletesDeclarado = DENOMINACIONES.reduce(
    (acc, denom) => acc + (cantidades[denom] || 0) * denom,
    0
  );

  const totalConsolidado = totalBilletesDeclarado + vouchersTarjetas;

  const fechaFormateada = new Date(fechaApertura).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Ejecución definitiva del cierre ciego
  const handleConfirmarCierre = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const billetesArray: ConteoDenominacion[] = DENOMINACIONES.map((denom) => ({
      denominacion: denom,
      cantidad: cantidades[denom] || 0,
    }));

    try {
      const result = await cerrarCajaCiegaAction({
        cajaSesionId,
        billetes: billetesArray,
        totalVouchersTarjetas: vouchersTarjetas,
        observaciones: observaciones.trim() || undefined,
      });

      if (result.error) {
        setErrorMessage(result.error);
        setIsSubmitting(false);
        setIsConfirmModalOpen(false);
        return;
      }

      // Deslogueo completado por backend: redirigir a login
      window.location.href = '/login?cierre=exitoso';
    } catch (err) {
      console.error('Error al sellar caja:', err);
      setErrorMessage('Ocurrió un error inesperado al procesar el cierre. Por favor reintente.');
      setIsSubmitting(false);
      setIsConfirmModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Alert Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="p-1.5 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Volver al Rack"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold font-mono uppercase tracking-wide text-foreground">
                  Arqueo Ciego y Cierre de Turno
                </h1>
                <p className="text-xs text-muted-foreground font-mono">
                  PROTOCOLO FINANCIERO [CAJA-03] / [CAJA-05]
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-right">
          <div className="text-right">
            <p className="text-xs font-mono text-foreground">{cajeroNombre}</p>
            <p className="text-[11px] font-mono text-muted-foreground">
              Turno iniciado a las {fechaFormateada} hs
            </p>
          </div>
          <Badge className="px-2.5 py-1 h-auto rounded-md bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400 font-mono text-xs uppercase">
            {rol}
          </Badge>
          <ThemeToggle />
        </div>
      </div>

      {/* Regla Crítica Antifraude */}
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 flex items-start gap-3 backdrop-blur-sm">
        <CircleAlert className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-semibold uppercase tracking-wider font-mono">
            Auditoría Ciega Estricta (Anti-Fraude)
          </p>
          <p className="opacity-85 leading-relaxed">
            Por normativa de seguridad financiera, el sistema <strong>no exhibe el saldo teórico esperado</strong> bajo ninguna circunstancia. Declare el recuento físico exacto de billetes y comprobantes. La validación matemática de diferencias se procesará de forma atómica en el backend al sellar el turno.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs font-mono flex items-center gap-2">
          <CircleAlert className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Pase de Posta — Habitaciones ocupadas traspasadas al turno siguiente */}
      <Card className="border border-border shadow-xl py-0">
        <CardContent className="p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="flex items-center gap-2 text-foreground font-mono text-sm font-semibold">
              <BedDouble className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>PASE DE POSTA — HABITACIONES OCUPADAS QUE PASAN AL TURNO SIGUIENTE</span>
            </div>
            <Badge className="px-2.5 py-0.5 text-[11px] font-mono font-bold bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400 self-start sm:self-auto">
              {pasePosta.length} habitación(es)
            </Badge>
          </div>

          {pasePosta.length === 0 ? (
            <p className="text-xs font-mono text-muted-foreground py-1">
              No hay habitaciones ocupadas activas al momento del cierre. El siguiente turno inicia sin traspasos pendientes.
            </p>
          ) : (
            <Table className="text-xs font-mono">
              <TableHeader className="bg-muted/50 text-[11px] uppercase">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="py-2 px-3 h-auto text-muted-foreground">Habitación</TableHead>
                  <TableHead className="py-2 px-3 h-auto text-muted-foreground">Categoría</TableHead>
                  <TableHead className="py-2 px-3 h-auto text-muted-foreground">Ingreso</TableHead>
                  <TableHead className="py-2 px-3 h-auto text-muted-foreground">Vencimiento est.</TableHead>
                  <TableHead className="py-2 px-3 h-auto text-right text-muted-foreground">Saldo acumulado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pasePosta.map((item) => {
                  const ingresoStr = new Date(item.fecha_ingreso).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const vencStr = new Date(item.fecha_vencimiento_estimada).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <TableRow key={item.estadia_id} className="border-border">
                      <TableCell className="py-2 px-3 font-bold text-foreground">
                        Hab. {item.habitacion_numero}
                      </TableCell>
                      <TableCell className="py-2 px-3 text-foreground/80">{item.categoria}</TableCell>
                      <TableCell className="py-2 px-3 text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          {ingresoStr} hs
                        </span>
                      </TableCell>
                      <TableCell className="py-2 px-3 text-muted-foreground">{vencStr} hs</TableCell>
                      <TableCell className="py-2 px-3 text-right font-semibold text-amber-700 dark:text-amber-400">
                        ${item.saldo_pendiente.toLocaleString('es-AR')}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Grid: Planilla de Billetes (Izquierda) + Comprobantes y Totales (Derecha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Planilla de Conteo Físico por Denominación */}
        <Card className="lg:col-span-7 border border-border shadow-xl py-0">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
              <div className="flex items-center gap-2 text-foreground font-mono text-sm font-semibold">
                <Banknote className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>DESGLOSE FÍSICO DE BILLETES</span>
              </div>
              <span className="text-xs font-mono text-muted-foreground">Moneda: ARS ($)</span>
            </div>

            <div className="space-y-3">
              {DENOMINACIONES.map((denom) => {
                const cantidad = cantidades[denom] || 0;
                const subtotal = cantidad * denom;

                return (
                  <div
                    key={denom}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 border border-border hover:border-ring/40 transition-colors"
                  >
                    {/* Denominación Badge */}
                    <div className="w-32 flex items-center gap-2">
                      <Badge className="px-2.5 py-1 h-auto rounded-md bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-sm">
                        ${denom.toLocaleString('es-AR')}
                      </Badge>
                    </div>

                    {/* Controles de Cantidad */}
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => updateCantidad(denom, -10)}
                        className="font-mono text-xs h-8 px-2 cursor-pointer"
                        title="Restar 10"
                      >
                        -10
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => updateCantidad(denom, -1)}
                        className="h-8 w-8 cursor-pointer"
                        title="Restar 1"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </Button>

                      <Input
                        type="number"
                        min="0"
                        value={cantidad === 0 ? '' : cantidad}
                        placeholder="0"
                        onChange={(e) => setCantidadDirecta(denom, e.target.value)}
                        className="w-20 h-8 px-2 text-center font-mono font-bold text-base bg-background focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
                      />

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => updateCantidad(denom, 1)}
                        className="h-8 w-8 cursor-pointer"
                        title="Sumar 1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => updateCantidad(denom, 10)}
                        className="font-mono text-xs h-8 px-2 cursor-pointer"
                        title="Sumar 10"
                      >
                        +10
                      </Button>
                    </div>

                    {/* Subtotal Denominación */}
                    <div className="sm:w-32 text-right">
                      <span className="text-[11px] font-mono text-muted-foreground block sm:hidden">
                        Subtotal:
                      </span>
                      <span className="font-mono text-sm font-semibold text-foreground">
                        ${subtotal.toLocaleString('es-AR')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Subtotal Efectivo Bar */}
            <div className="mt-5 p-4 rounded-lg bg-muted/50 border border-border flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wide">
                Subtotal Efectivo Físico:
              </span>
              <span className="text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400">
                ${totalBilletesDeclarado.toLocaleString('es-AR')}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Vouchers, Observaciones & Gran Total */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card Comprobantes Digitales */}
          <Card className="border border-border shadow-xl py-0">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-foreground font-mono text-sm font-semibold pb-3 border-b border-border">
                <Calculator className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
                <span>COMPROBANTES NO EFECTIVO</span>
              </div>

              {/* Vouchers Tarjetas */}
              <div>
                <label className="flex items-center gap-2 text-xs font-mono text-foreground/80 mb-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
                  <span>Total Vouchers / Tarjeta:</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground pointer-events-none">
                    $
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="100"
                    value={vouchersTarjetas === 0 ? '' : vouchersTarjetas}
                    placeholder="0"
                    onChange={(e) => setVouchersTarjetas(Math.max(0, Number(e.target.value) || 0))}
                    className="h-9 pl-8 pr-3 bg-background font-mono text-sm focus-visible:border-cyan-500 focus-visible:ring-cyan-500/30"
                  />
                </div>
                <p className="text-[11px] font-mono text-muted-foreground mt-1">
                  Suma total de cupones de posnet físico impresos en el turno.
                </p>
              </div>

              {/* Observaciones de Cierre */}
              <div className="pt-2">
                <label className="flex items-center gap-2 text-xs font-mono text-foreground/80 mb-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Observaciones del Turno (Opcional):</span>
                </label>
                <textarea
                  rows={3}
                  value={observaciones}
                  placeholder="Indique cualquier incidente, cambio entregado de más o aclaración..."
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="w-full p-2.5 bg-background border border-input rounded-lg font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 transition-colors resize-none"
                />
              </div>
            </CardContent>
          </Card>

          {/* Card Consolidado & Acción */}
          <Card className="border border-border shadow-xl py-0">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Resumen Declarado de Turno
              </h3>

              <Separator />

              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between text-foreground/80">
                  <span>Efectivo Físico:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    ${totalBilletesDeclarado.toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="flex justify-between text-foreground/80">
                  <span>Vouchers / Tarjeta:</span>
                  <span className="font-semibold text-cyan-700 dark:text-cyan-400">
                    ${vouchersTarjetas.toLocaleString('es-AR')}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="flex justify-between items-baseline pt-1">
                <span className="text-sm font-mono font-bold uppercase text-foreground/80">
                  Total Declarado:
                </span>
                <span className="text-2xl font-mono font-black text-foreground">
                  ${totalConsolidado.toLocaleString('es-AR')}
                </span>
              </div>

              <Button
                type="button"
                onClick={() => setIsConfirmModalOpen(true)}
                className="w-full h-11 rounded-xl font-mono font-bold text-sm uppercase tracking-wide bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-500/20 border border-red-500/40 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Sellar Caja y Finalizar Turno</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal de Confirmación Irreversible */}
      <Dialog
        open={isConfirmModalOpen}
        onOpenChange={(open) => {
          if (!isSubmitting) setIsConfirmModalOpen(open);
        }}
      >
        <DialogContent
          className="sm:max-w-md border border-red-500/30 p-6 gap-5"
          showCloseButton={!isSubmitting}
        >
          <DialogHeader>
            <div className="flex items-center gap-3 text-red-700 dark:text-red-400">
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/25">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <DialogTitle className="font-mono font-bold text-base text-foreground uppercase tracking-tight">
                  Confirmación Irreversible
                </DialogTitle>
                <DialogDescription className="text-xs font-mono text-muted-foreground mt-0.5">
                  Sellado Inmutable de Turno
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Efectivo declarado:</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                ${totalBilletesDeclarado.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tarjeta declarada:</span>
              <span className="text-cyan-700 dark:text-cyan-400 font-bold">
                ${vouchersTarjetas.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between font-bold text-sm">
              <span className="text-foreground uppercase">Gran Total:</span>
              <span className="text-foreground">
                ${totalConsolidado.toLocaleString('es-AR')}
              </span>
            </div>
            {pasePosta.length > 0 && (
              <div className="border-t border-border pt-2 flex justify-between text-blue-700 dark:text-blue-400">
                <span>Pase de Posta (ocupadas):</span>
                <span className="font-bold">{pasePosta.length} habitación(es)</span>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs font-mono leading-relaxed">
            <strong>ADVERTENCIA:</strong> Esta acción no se puede deshacer. Una vez confirmado el arqueo, la caja pasará a estado <strong>CERRADA</strong>, se registrará el evento en la auditoría inalterable y su sesión de operador se cerrará de forma automática.
          </div>

          <DialogFooter className="bg-transparent border-t-0 mx-0 mb-0 p-0 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setIsConfirmModalOpen(false)}
              className="font-mono text-xs h-9 px-4 cursor-pointer"
            >
              Cancelar y Revisar
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmarCierre}
              className="bg-red-600 hover:bg-red-700 dark:hover:bg-red-500 text-white font-mono font-bold text-xs uppercase tracking-wider h-9 px-5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sellando Caja...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmar Sellado</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
