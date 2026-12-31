'use client';

import { useId, useState } from 'react';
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
  FileText,
  Download,
  LogOut,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import {
  cerrarCajaCiegaAction,
  finalizarTurnoSignOutAction,
  verificarArqueoCajaAction,
} from '@/actions/caja';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import type {
  ComprobanteCierreCaja,
  ConteoDenominacion,
  PasePostaItem,
  VerificacionArqueoCaja,
} from '@/types';
import type { CierreCajaPdfData } from '@/lib/pdf/cierreCajaPdf';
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

function formatDateTimeAr(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatMoney(val: number): string {
  return `$ ${val.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function buildPdfDataFromComprobante(comp: ComprobanteCierreCaja): CierreCajaPdfData {
  return {
    hotelNombre: comp.hotelNombre,
    cajaSesionId: comp.cajaSesionId,
    cajeroNombre: comp.cajeroNombre,
    turnoNombre: comp.turnoNombre,
    fechaApertura: comp.fechaApertura,
    fechaCierre: comp.fechaCierre,
    saldoInicial: comp.saldoInicial,
    totalIngresosEfectivo: comp.totalIngresosEfectivo,
    totalEgresosEfectivo: comp.totalEgresosEfectivo,
    totalIngresosTarjeta: comp.totalIngresosTarjeta,
    totalEgresosTarjeta: comp.totalEgresosTarjeta,
    totalIngresos: comp.totalIngresos,
    totalEgresos: comp.totalEgresos,
    montoDeclaradoEfectivo: comp.montoDeclaradoEfectivo,
    saldoProximoTurno: comp.saldoProximoTurno,
    efectivoRetiroSobre: comp.efectivoRetiroSobre,
    totalVouchersTarjetas: comp.totalVouchersTarjetas,
    mostrarConciliacionSistema:
      !comp.modoCiego && comp.montoSistemaEfectivo !== undefined,
    montoSistemaEfectivo: comp.montoSistemaEfectivo,
    diferenciaEfectivo: comp.diferenciaEfectivo,
    billetes: comp.billetes,
    movimientos: comp.movimientos.map((m) => ({
      horaStr: m.horaStr,
      tipo: m.tipo,
      concepto: m.concepto,
      habitacionNumero: m.habitacionNumero,
      medioPago: m.medioPago,
      importe: m.importe ?? 0,
    })),
    pasePosta: comp.pasePosta,
    observaciones: comp.observaciones,
  };
}

export function CierreCajaForm({
  cajaSesionId,
  cajeroNombre,
  rol,
  fechaApertura,
  pasePosta = [],
}: CierreCajaFormProps) {
  const baseId = useId();
  const vouchersId = `${baseId}-vouchers`;
  const observacionesId = `${baseId}-observaciones`;
  const saldoProximoInputId = `${baseId}-saldo-proximo`;
  const saldoProximoErrId = `${baseId}-saldo-proximo-error`;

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
  const [vouchersInput, setVouchersInput] = useState<string>('');
  const [observaciones, setObservaciones] = useState<string>('');

  // Saldo dejado para el próximo turno
  const [modoSaldoProximo, setModoSaldoProximo] = useState<'cero' | 'personalizado'>('cero');
  const [saldoProximoInput, setSaldoProximoInput] = useState<string>('');
  const [saldoProximoTouched, setSaldoProximoTouched] = useState<boolean>(false);

  // Estados de verificación, confirmación y comprobante
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificacion, setVerificacion] = useState<VerificacionArqueoCaja | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [comprobanteCierre, setComprobanteCierre] = useState<ComprobanteCierreCaja | null>(null);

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

  const parsedVouchers = Number(vouchersInput.replace(',', '.'));
  const vouchersTarjetas =
    vouchersInput.trim() === '' || !Number.isFinite(parsedVouchers) || parsedVouchers < 0
      ? 0
      : parsedVouchers;

  const parsedSaldoProximo = Number(saldoProximoInput.replace(',', '.'));
  const saldoProximoValido =
    modoSaldoProximo === 'cero' ||
    (saldoProximoInput.trim() !== '' &&
      Number.isFinite(parsedSaldoProximo) &&
      parsedSaldoProximo >= 0 &&
      parsedSaldoProximo <= totalBilletesDeclarado);

  const saldoProximoTurno =
    modoSaldoProximo === 'cero'
      ? 0
      : Number.isFinite(parsedSaldoProximo) && parsedSaldoProximo >= 0
        ? parsedSaldoProximo
        : 0;

  const saldoExcedeEfectivo =
    modoSaldoProximo === 'personalizado' &&
    saldoProximoInput.trim() !== '' &&
    Number.isFinite(parsedSaldoProximo) &&
    parsedSaldoProximo > totalBilletesDeclarado;

  const saldoProximoError =
    modoSaldoProximo === 'personalizado'
      ? saldoExcedeEfectivo
        ? `El saldo dejado no puede superar el efectivo físico contado (${formatMoney(totalBilletesDeclarado)}).`
        : saldoProximoTouched && !saldoProximoValido
          ? 'Ingrese un monto válido mayor o igual a 0.'
          : null
      : null;

  const efectivoRetiroSobre = Math.max(0, totalBilletesDeclarado - saldoProximoTurno);
  const totalConsolidado = totalBilletesDeclarado + vouchersTarjetas;

  const fechaFormateada = new Date(fechaApertura).toLocaleTimeString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  // Paso 1: Verificar arqueo antes de abrir el modal de confirmación
  const handleIniciarSellado = async () => {
    setErrorMessage(null);

    if (modoSaldoProximo === 'personalizado') {
      setSaldoProximoTouched(true);
      if (!saldoProximoValido) {
        setErrorMessage(
          parsedSaldoProximo > totalBilletesDeclarado
            ? 'El saldo inicial dejado para el próximo turno no puede superar el efectivo físico contado.'
            : 'Ingrese un monto válido para el saldo del próximo turno.'
        );
        return;
      }
    }

    setIsVerifying(true);
    try {
      const check = await verificarArqueoCajaAction({
        cajaSesionId,
        montoDeclaradoEfectivo: totalBilletesDeclarado,
      });

      if (check.error) {
        setErrorMessage(check.error);
        return;
      }

      setVerificacion(check);
      setIsConfirmModalOpen(true);
    } catch (err) {
      console.error('Error al verificar arqueo:', err);
      setErrorMessage('No se pudo verificar el arqueo antes de sellar. Intente nuevamente.');
    } finally {
      setIsVerifying(false);
    }
  };

  // Paso 2: Ejecución definitiva del cierre ciego (sin signOut para permitir impresión)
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
        saldoProximoTurno,
        observaciones: observaciones.trim() || undefined,
      });

      if (result.error) {
        setErrorMessage(result.error);
        setIsSubmitting(false);
        setIsConfirmModalOpen(false);
        return;
      }

      setIsConfirmModalOpen(false);
      setIsSubmitting(false);

      if (result.comprobante) {
        setComprobanteCierre(result.comprobante);
        try {
          const { openCierreCajaPdf } = await import('@/lib/pdf/cierreCajaPdf');
          const pdfRes = openCierreCajaPdf(
            buildPdfDataFromComprobante(result.comprobante)
          );
          if (!pdfRes.opened && pdfRes.downloaded) {
            setPdfNotice(
              `El navegador bloqueó la apertura en nueva pestaña, por lo que el comprobante (${pdfRes.filename}) se descargó automáticamente.`
            );
          } else {
            setPdfNotice(null);
          }
        } catch (pdfErr) {
          console.error('Error al generar el PDF de cierre:', pdfErr);
          setPdfNotice(
            'El turno se cerró correctamente. Utilice los botones de abajo para abrir o descargar el PDF.'
          );
        }
      } else {
        await finalizarTurnoSignOutAction();
        window.location.href = '/login?cierre=exitoso';
      }
    } catch (err) {
      console.error('Error al sellar caja:', err);
      setErrorMessage('Ocurrió un error inesperado al procesar el cierre. Por favor reintente.');
      setIsSubmitting(false);
      setIsConfirmModalOpen(false);
    }
  };

  const handleAbrirPdf = async () => {
    if (!comprobanteCierre) return;
    setIsGeneratingPdf(true);
    try {
      const { openCierreCajaPdf } = await import('@/lib/pdf/cierreCajaPdf');
      const pdfRes = openCierreCajaPdf(buildPdfDataFromComprobante(comprobanteCierre));
      if (!pdfRes.opened && pdfRes.downloaded) {
        setPdfNotice(
          `El navegador bloqueó la apertura en nueva pestaña. El PDF (${pdfRes.filename}) se descargó automáticamente.`
        );
      } else {
        setPdfNotice(null);
      }
    } catch (err) {
      console.error('Error al abrir el PDF de cierre:', err);
      setPdfNotice('No se pudo abrir el PDF. Intente descargarlo directamente.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDescargarPdf = async () => {
    if (!comprobanteCierre) return;
    setIsGeneratingPdf(true);
    try {
      const { downloadCierreCajaPdf } = await import('@/lib/pdf/cierreCajaPdf');
      const filename = downloadCierreCajaPdf(
        buildPdfDataFromComprobante(comprobanteCierre)
      );
      setPdfNotice(`Comprobante descargado correctamente: ${filename}`);
    } catch (err) {
      console.error('Error al descargar el PDF de cierre:', err);
      setPdfNotice('No se pudo descargar el PDF. Intente nuevamente.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleFinalizarYSalir = async () => {
    setIsSigningOut(true);
    try {
      await finalizarTurnoSignOutAction();
    } finally {
      window.location.href = '/login?cierre=exitoso';
    }
  };

  // ============================================================================
  // VISTA POST-CIERRE: COMPROBANTE DE CIERRE DE CAJA + ACCIONES PDF
  // ============================================================================
  if (comprobanteCierre) {
    const billetesConCantidad = comprobanteCierre.billetes.filter((b) => b.cantidad > 0);
    const netoEfectivoTurno =
      comprobanteCierre.saldoInicial +
      comprobanteCierre.totalIngresosEfectivo -
      comprobanteCierre.totalEgresosEfectivo;
    const netoTarjetaTurno =
      comprobanteCierre.totalIngresosTarjeta - comprobanteCierre.totalEgresosTarjeta;

    return (
      <div className="space-y-6">
        {/* Barra de acciones */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-foreground">
                Turno cerrado y caja sellada correctamente
              </h1>
              <p className="text-xs text-muted-foreground">
                Abra o descargue el comprobante PDF para imprimir o archivar, y luego finalice su sesión.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              disabled={isGeneratingPdf}
              onClick={handleAbrirPdf}
              className="flex-1 sm:flex-none h-10 rounded-xl gap-2 text-xs font-semibold cursor-pointer"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>Abrir PDF para imprimir</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isGeneratingPdf}
              onClick={handleDescargarPdf}
              className="flex-1 sm:flex-none h-10 rounded-xl gap-2 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Descargar PDF</span>
            </Button>
            <Button
              type="button"
              disabled={isSigningOut}
              onClick={handleFinalizarYSalir}
              className="flex-1 sm:flex-none h-10 rounded-xl gap-2 text-xs font-semibold cursor-pointer"
            >
              {isSigningOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>
                {isSigningOut ? 'Cerrando sesión...' : 'Finalizar y cerrar sesión'}
              </span>
            </Button>
          </div>
        </div>

        {pdfNotice && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-700 dark:text-blue-400 text-xs flex items-center gap-2"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>{pdfNotice}</span>
          </div>
        )}

        {/* Vista previa en pantalla del comprobante */}
        <Card className="max-w-3xl mx-auto rounded-2xl border border-border bg-white text-zinc-950 shadow-xl py-0">
          <CardContent className="p-6 sm:p-8 space-y-6 text-xs">
            {/* Encabezado del Comprobante */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b-2 border-zinc-900">
              <div>
                <p className="text-base font-black uppercase tracking-tight text-zinc-950">
                  {comprobanteCierre.hotelNombre}
                </p>
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-700 mt-0.5">
                  Comprobante de Cierre de Caja
                </h2>
              </div>
              <div className="sm:text-right font-mono text-[11px] text-zinc-700 space-y-0.5">
                <p>
                  <span className="font-semibold">Sesión:</span> #
                  {comprobanteCierre.cajaSesionId.slice(0, 8).toUpperCase()}
                </p>
                <p>
                  <span className="font-semibold">Turno:</span> {comprobanteCierre.turnoNombre}
                </p>
                <p>
                  <span className="font-semibold">Responsable:</span>{' '}
                  {comprobanteCierre.cajeroNombre}
                </p>
              </div>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-zinc-50 border border-zinc-200 font-mono text-[11px]">
              <div>
                <span className="text-zinc-500 block uppercase text-[10px]">Apertura</span>
                <span className="font-semibold text-zinc-900">
                  {formatDateTimeAr(comprobanteCierre.fechaApertura)} hs
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block uppercase text-[10px]">Cierre</span>
                <span className="font-semibold text-zinc-900">
                  {formatDateTimeAr(comprobanteCierre.fechaCierre)} hs
                </span>
              </div>
            </div>

            {/* Resumen General */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200">
                <span className="text-[10px] uppercase text-zinc-500 block">Total Ingresos</span>
                <span className="text-sm font-bold text-emerald-700">
                  {formatMoney(comprobanteCierre.totalIngresos)}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200">
                <span className="text-[10px] uppercase text-zinc-500 block">Total Egresos</span>
                <span className="text-sm font-bold text-red-700">
                  {formatMoney(comprobanteCierre.totalEgresos)}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200">
                <span className="text-[10px] uppercase text-zinc-500 block">Total Efectivo</span>
                <span className="text-sm font-bold text-zinc-950">
                  {formatMoney(netoEfectivoTurno)}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200">
                <span className="text-[10px] uppercase text-zinc-500 block">Total Tarjeta</span>
                <span className="text-sm font-bold text-zinc-950">
                  {formatMoney(netoTarjetaTurno)}
                </span>
              </div>
            </div>

            {/* Totales Separados: Efectivo y Tarjeta */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800 border-b border-zinc-200 pb-1">
                Totales por Medio de Pago (Separados)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-[11px]">
                {/* Bloque Efectivo */}
                <div className="rounded-lg border border-zinc-300 overflow-hidden">
                  <div className="px-3 py-2 bg-zinc-900 text-white font-bold uppercase text-[11px]">
                    Efectivo
                  </div>
                  <div className="divide-y divide-zinc-200">
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Saldo inicial</span>
                      <span className="font-semibold">
                        {formatMoney(comprobanteCierre.saldoInicial)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Total ingresos efectivo</span>
                      <span className="font-semibold text-emerald-700">
                        + {formatMoney(comprobanteCierre.totalIngresosEfectivo)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Total egresos efectivo</span>
                      <span className="font-semibold text-red-700">
                        - {formatMoney(comprobanteCierre.totalEgresosEfectivo)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2 bg-zinc-50 font-bold">
                      <span>Neto efectivo del turno</span>
                      <span>{formatMoney(netoEfectivoTurno)}</span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Efectivo físico contado</span>
                      <span className="font-bold">
                        {formatMoney(comprobanteCierre.montoDeclaradoEfectivo)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Saldo dejado (próximo turno)</span>
                      <span className="font-semibold">
                        {formatMoney(comprobanteCierre.saldoProximoTurno)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2.5 bg-zinc-100 border-t border-zinc-900 font-black text-zinc-950">
                      <span>EFECTIVO A RETIRAR (SOBRE)</span>
                      <span>{formatMoney(comprobanteCierre.efectivoRetiroSobre)}</span>
                    </div>
                    {!comprobanteCierre.modoCiego &&
                      comprobanteCierre.montoSistemaEfectivo !== undefined && (
                        <>
                          <div className="flex justify-between px-3 py-2">
                            <span className="text-zinc-600">Total sistema efectivo</span>
                            <span className="font-semibold">
                              {formatMoney(comprobanteCierre.montoSistemaEfectivo)}
                            </span>
                          </div>
                          <div className="flex justify-between px-3 py-2 font-bold">
                            <span className="text-zinc-600">Diferencia de arqueo</span>
                            <span>
                              {(comprobanteCierre.diferenciaEfectivo ?? 0) === 0
                                ? 'Sin diferencia ($ 0)'
                                : `${(comprobanteCierre.diferenciaEfectivo ?? 0) > 0 ? 'Sobrante +' : 'Faltante -'}${formatMoney(Math.abs(comprobanteCierre.diferenciaEfectivo ?? 0))}`}
                            </span>
                          </div>
                        </>
                      )}
                  </div>
                </div>

                {/* Bloque Tarjeta / No Efectivo */}
                <div className="rounded-lg border border-zinc-300 overflow-hidden self-start">
                  <div className="px-3 py-2 bg-zinc-900 text-white font-bold uppercase text-[11px]">
                    Tarjeta / No Efectivo
                  </div>
                  <div className="divide-y divide-zinc-200">
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Total ingresos tarjeta</span>
                      <span className="font-semibold text-emerald-700">
                        + {formatMoney(comprobanteCierre.totalIngresosTarjeta)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-zinc-600">Total egresos tarjeta</span>
                      <span className="font-semibold text-red-700">
                        - {formatMoney(comprobanteCierre.totalEgresosTarjeta)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2 bg-zinc-50 font-bold">
                      <span>Neto tarjeta del turno</span>
                      <span>{formatMoney(netoTarjetaTurno)}</span>
                    </div>
                    <div className="flex justify-between px-3 py-2.5 bg-zinc-100 border-t border-zinc-900 font-black text-zinc-950">
                      <span>Total vouchers / tarjeta declarados</span>
                      <span>{formatMoney(comprobanteCierre.totalVouchersTarjetas)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Desglose de Billetes */}
            {billetesConCantidad.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800 border-b border-zinc-200 pb-1">
                  Desglose Físico de Billetes
                </h3>
                <table className="w-full text-[11px] font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-300 text-zinc-600">
                      <th className="py-1.5 text-left font-semibold">Denominación</th>
                      <th className="py-1.5 text-center font-semibold">Cantidad</th>
                      <th className="py-1.5 text-right font-semibold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billetesConCantidad.map((item) => (
                      <tr key={item.denominacion} className="border-b border-zinc-100">
                        <td className="py-1.5">{formatMoney(item.denominacion)}</td>
                        <td className="py-1.5 text-center">{item.cantidad}</td>
                        <td className="py-1.5 text-right font-semibold">
                          {formatMoney(item.denominacion * item.cantidad)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Detalle de Movimientos del Turno */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                  Movimientos del Turno ({comprobanteCierre.movimientos.length})
                </h3>
              </div>
              {comprobanteCierre.movimientos.length === 0 ? (
                <p className="text-zinc-500 font-mono text-[11px]">
                  Sin movimientos registrados en el turno.
                </p>
              ) : (
                <table className="w-full text-[11px] font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-300 text-zinc-600">
                      <th className="py-1.5 text-left font-semibold">Hora</th>
                      <th className="py-1.5 text-left font-semibold">Tipo</th>
                      <th className="py-1.5 text-left font-semibold">Concepto</th>
                      <th className="py-1.5 text-left font-semibold">Hab.</th>
                      <th className="py-1.5 text-left font-semibold">Medio</th>
                      <th className="py-1.5 text-right font-semibold">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comprobanteCierre.movimientos.map((mov, idx) => (
                      <tr key={`${mov.horaStr}-${idx}`} className="border-b border-zinc-100">
                        <td className="py-1.5">{mov.horaStr}</td>
                        <td
                          className={`py-1.5 font-semibold ${
                            mov.tipo === 'EGRESO' ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {mov.tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'}
                        </td>
                        <td className="py-1.5 font-sans">{mov.concepto}</td>
                        <td className="py-1.5">
                          {mov.habitacionNumero ? `Hab. ${mov.habitacionNumero}` : '—'}
                        </td>
                        <td className="py-1.5 font-sans">{mov.medioPago}</td>
                        <td
                          className={`py-1.5 text-right font-semibold ${
                            mov.tipo === 'EGRESO' ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {mov.tipo === 'EGRESO' ? '-' : '+'}
                          {formatMoney(mov.importe ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pase de Posta */}
            {comprobanteCierre.pasePosta.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800 border-b border-zinc-200 pb-1">
                  Pase de Posta — Habitaciones Activas al Cierre ({comprobanteCierre.pasePosta.length})
                </h3>
                <table className="w-full text-[11px] font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-300 text-zinc-600">
                      <th className="py-1.5 text-left font-semibold">Habitación</th>
                      <th className="py-1.5 text-left font-semibold">Categoría</th>
                      <th className="py-1.5 text-right font-semibold">Saldo pendiente</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comprobanteCierre.pasePosta.map((hab) => (
                      <tr key={hab.estadia_id} className="border-b border-zinc-100">
                        <td className="py-1.5 font-bold">Hab. {hab.habitacion_numero}</td>
                        <td className="py-1.5 font-sans">{hab.categoria}</td>
                        <td className="py-1.5 text-right font-semibold">
                          {formatMoney(hab.saldo_pendiente)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Observaciones */}
            {comprobanteCierre.observaciones && (
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800 border-b border-zinc-200 pb-1">
                  Observaciones del Cierre
                </h3>
                <p className="text-xs text-zinc-800 whitespace-pre-wrap">
                  {comprobanteCierre.observaciones}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // ============================================================================
  // VISTA PRINCIPAL: FORMULARIO DE CONTEO Y CIERRE DE CAJA
  // ============================================================================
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
            Declare el recuento físico exacto de billetes, indique cuánto saldo inicial quedará en caja para el turno entrante y el total de comprobantes de tarjeta. Al sellar, el sistema verificará la conciliación y generará el comprobante imprimible de cierre.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs font-mono flex items-center gap-2"
        >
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
                  const ingresoStr = new Date(item.fecha_ingreso).toLocaleTimeString('es-AR', {
                    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  });
                  const vencStr = new Date(item.fecha_vencimiento_estimada).toLocaleTimeString(
                    'es-AR',
                    {
                      timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    }
                  );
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

      {/* Grid: Planilla de Billetes (Izquierda) + Saldo Próximo Turno, Comprobantes y Totales (Derecha) */}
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
                const inputId = `${baseId}-denom-${denom}`;

                return (
                  <div
                    key={denom}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 border border-border hover:border-ring/40 transition-colors"
                  >
                    {/* Denominación Badge */}
                    <div className="w-32 flex items-center gap-2">
                      <label htmlFor={inputId} className="cursor-pointer">
                        <Badge className="px-2.5 py-1 h-auto rounded-md bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-sm">
                          ${denom.toLocaleString('es-AR')}
                        </Badge>
                      </label>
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
                        aria-label={`Restar 1 billete de $${denom}`}
                        onClick={() => updateCantidad(denom, -1)}
                        className="h-8 w-8 cursor-pointer"
                        title="Restar 1"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </Button>

                      <Input
                        id={inputId}
                        name={`billete_${denom}`}
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        aria-label={`Cantidad de billetes de $${denom}`}
                        value={cantidad === 0 ? '' : cantidad}
                        placeholder="0"
                        onChange={(e) => setCantidadDirecta(denom, e.target.value)}
                        className="w-20 h-8 px-2 text-center font-mono font-bold text-base bg-background focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
                      />

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Sumar 1 billete de $${denom}`}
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
                Subtotal Efectivo Físico Contado:
              </span>
              <span className="text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400">
                ${totalBilletesDeclarado.toLocaleString('es-AR')}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Saldo Próximo Turno, Vouchers, Observaciones & Gran Total */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card Saldo para el Próximo Turno */}
          <Card className="border border-border shadow-xl py-0">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-foreground font-mono text-sm font-semibold pb-3 border-b border-border">
                <Wallet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>SALDO PARA EL PRÓXIMO TURNO</span>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="sr-only">Destino del efectivo físico contado</legend>

                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    modoSaldoProximo === 'cero'
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-muted/30 border-border hover:bg-muted/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="modoSaldoProximo"
                    value="cero"
                    checked={modoSaldoProximo === 'cero'}
                    onChange={() => {
                      setModoSaldoProximo('cero');
                      setSaldoProximoTouched(false);
                    }}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-foreground">
                      Dejar caja en $0 (retirar todo)
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Todo el efectivo contado se guarda en el sobre de retiro.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    modoSaldoProximo === 'personalizado'
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-muted/30 border-border hover:bg-muted/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="modoSaldoProximo"
                    value="personalizado"
                    checked={modoSaldoProximo === 'personalizado'}
                    onChange={() => setModoSaldoProximo('personalizado')}
                    className="mt-0.5 accent-amber-600"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-foreground">
                      Dejar saldo inicial para el próximo turno
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Indique cuánto efectivo queda en caja para cambio del turno entrante.
                    </p>
                  </div>
                </label>
              </fieldset>

              {modoSaldoProximo === 'personalizado' && (
                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor={saldoProximoInputId}
                    className="block text-xs font-mono text-foreground/80"
                  >
                    Monto que queda en caja ($ ARS):
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground pointer-events-none">
                      $
                    </span>
                    <Input
                      id={saldoProximoInputId}
                      name="saldoProximoTurno"
                      type="number"
                      min="0"
                      max={totalBilletesDeclarado}
                      step="any"
                      inputMode="decimal"
                      aria-invalid={Boolean(saldoProximoError)}
                      aria-describedby={saldoProximoError ? saldoProximoErrId : undefined}
                      value={saldoProximoInput}
                      placeholder="0"
                      onBlur={() => setSaldoProximoTouched(true)}
                      onChange={(e) => setSaldoProximoInput(e.target.value)}
                      className="h-9 pl-8 pr-3 bg-background font-mono text-sm font-bold focus-visible:border-amber-500 focus-visible:ring-amber-500/30"
                    />
                  </div>
                  {saldoProximoError ? (
                    <p
                      id={saldoProximoErrId}
                      role="alert"
                      className="text-[11px] text-red-600 dark:text-red-400"
                    >
                      {saldoProximoError}
                    </p>
                  ) : (
                    <p className="text-[11px] font-mono text-muted-foreground">
                      Máximo disponible: {formatMoney(totalBilletesDeclarado)}.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card Comprobantes Digitales */}
          <Card className="border border-border shadow-xl py-0">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-foreground font-mono text-sm font-semibold pb-3 border-b border-border">
                <Calculator className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
                <span>COMPROBANTES NO EFECTIVO</span>
              </div>

              {/* Vouchers Tarjetas */}
              <div>
                <label
                  htmlFor={vouchersId}
                  className="flex items-center gap-2 text-xs font-mono text-foreground/80 mb-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
                  <span>Total Vouchers / Tarjeta:</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground pointer-events-none">
                    $
                  </span>
                  <Input
                    id={vouchersId}
                    name="totalVouchersTarjetas"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={vouchersInput}
                    placeholder="0"
                    onChange={(e) => setVouchersInput(e.target.value)}
                    className="h-9 pl-8 pr-3 bg-background font-mono text-sm focus-visible:border-cyan-500 focus-visible:ring-cyan-500/30"
                  />
                </div>
                <p className="text-[11px] font-mono text-muted-foreground mt-1">
                  Suma total de cupones de posnet físico impresos en el turno.
                </p>
              </div>

              {/* Observaciones de Cierre */}
              <div className="pt-2">
                <label
                  htmlFor={observacionesId}
                  className="flex items-center gap-2 text-xs font-mono text-foreground/80 mb-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Observaciones del Turno (Opcional):</span>
                </label>
                <textarea
                  id={observacionesId}
                  name="observaciones"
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
                  <span>Efectivo Físico Contado:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    ${totalBilletesDeclarado.toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="flex justify-between text-foreground/80">
                  <span>Saldo dejado (próximo turno):</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    ${saldoProximoTurno.toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="flex justify-between text-foreground font-semibold">
                  <span>Efectivo a retirar (sobre):</span>
                  <span className="font-bold text-foreground">
                    ${efectivoRetiroSobre.toLocaleString('es-AR')}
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
                disabled={isVerifying || isSubmitting}
                onClick={handleIniciarSellado}
                className="w-full h-11 rounded-xl font-mono font-bold text-sm uppercase tracking-wide bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-500/20 border border-red-500/40 cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando arqueo...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Sellar Caja y Finalizar Turno</span>
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal de Confirmación Irreversible con Estado de Conciliación */}
      <Dialog
        open={isConfirmModalOpen}
        onOpenChange={(open) => {
          if (!isSubmitting) setIsConfirmModalOpen(open);
        }}
      >
        <DialogContent
          className="sm:max-w-md border border-red-500/30 p-6 gap-4 max-h-[90dvh] overflow-y-auto"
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

          {/* Estado de Conciliación */}
          {verificacion && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-xs font-mono space-y-2 ${
                verificacion.limiteAlcanzado
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                  : verificacion.coincide
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {verificacion.limiteAlcanzado ? (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Se alcanzó el límite de verificaciones previas para este turno (2/2). Puede revisar su conteo o continuar con el sellado.
                    </span>
                  </>
                ) : verificacion.coincide ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Coincide con sistema ✓</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {verificacion.modoCiego
                        ? 'Hay una diferencia con el saldo del sistema — revise el conteo antes de sellar'
                        : (verificacion.diferenciaEfectivo ?? 0) < 0
                          ? `Faltante detectado: ${formatMoney(verificacion.diferenciaEfectivo ?? 0)}`
                          : `Sobrante detectado: +${formatMoney(verificacion.diferenciaEfectivo ?? 0)}`}
                    </span>
                  </>
                )}
              </div>

              {!verificacion.modoCiego && verificacion.totalSistemaEfectivo !== undefined && (
                <div className="pt-2 border-t border-current/20 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>Saldo inicial:</span>
                    <span>{formatMoney(verificacion.montoInicial ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cobros efectivo:</span>
                    <span>{formatMoney(verificacion.cobrosEfectivo ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ingresos manuales efectivo:</span>
                    <span>{formatMoney(verificacion.ingresosEfectivo ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Egresos manuales efectivo:</span>
                    <span>- {formatMoney(verificacion.egresosEfectivo ?? 0)}</span>
                  </div>
                  <div className="flex justify-between font-bold pt-1 border-t border-current/20">
                    <span>Total sistema efectivo:</span>
                    <span>{formatMoney(verificacion.totalSistemaEfectivo)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Resumen de valores declarados */}
          <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Efectivo físico contado:</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                ${totalBilletesDeclarado.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Saldo dejado (próximo turno):</span>
              <span className="text-amber-700 dark:text-amber-400 font-bold">
                ${saldoProximoTurno.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Efectivo a retirar (sobre):</span>
              <span className="text-foreground font-bold">
                ${efectivoRetiroSobre.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vouchers / Tarjeta:</span>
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
            <strong>ADVERTENCIA:</strong> Esta acción no se puede deshacer. Una vez confirmado el arqueo, la caja pasará a estado <strong>CERRADA</strong>, se registrará en auditoría y se emitirá el comprobante para imprimir antes de finalizar su sesión.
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
