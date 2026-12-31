'use client';

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import type { ConteoDenominacion, PasePostaItem } from '@/types';

export interface CierreCajaPdfMovimiento {
  horaStr: string;
  tipo: 'INGRESO' | 'EGRESO';
  concepto: string;
  habitacionNumero?: string;
  medioPago: string;
  importe: number;
}

export interface CierreCajaPdfData {
  hotelNombre: string;
  cajaSesionId: string;
  cajeroNombre: string;
  turnoNombre: string;
  fechaApertura: string;
  fechaCierre: string;
  saldoInicial: number;
  totalIngresosEfectivo: number;
  totalEgresosEfectivo: number;
  totalIngresosTarjeta: number;
  totalEgresosTarjeta: number;
  totalIngresos: number;
  totalEgresos: number;
  montoDeclaradoEfectivo?: number;
  saldoProximoTurno?: number;
  efectivoRetiroSobre?: number;
  totalVouchersTarjetas?: number;
  mostrarConciliacionSistema?: boolean;
  montoSistemaEfectivo?: number;
  diferenciaEfectivo?: number;
  billetes?: ConteoDenominacion[];
  movimientos: CierreCajaPdfMovimiento[];
  pasePosta?: PasePostaItem[];
  observaciones?: string;
}

export interface OpenCierreCajaPdfResult {
  opened: boolean;
  downloaded: boolean;
  filename: string;
}

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: {
    finalY: number;
  };
};

const PAGE_MARGIN_X = 14;
const CONTENT_WIDTH = 182; // A4 width 210mm - 2 * 14mm
const FOOTER_RESERVED_MM = 16;

const COLOR_INK: [number, number, number] = [20, 20, 24];
const COLOR_MUTED: [number, number, number] = [95, 98, 108];
const COLOR_BORDER: [number, number, number] = [205, 208, 214];
const COLOR_BORDER_STRONG: [number, number, number] = [40, 44, 52];
const COLOR_BG_SUBTLE: [number, number, number] = [245, 246, 248];
const COLOR_BG_HEADER: [number, number, number] = [34, 38, 46];
const COLOR_BG_HIGHLIGHT: [number, number, number] = [235, 238, 242];
const COLOR_INGRESO: [number, number, number] = [15, 110, 72];
const COLOR_EGRESO: [number, number, number] = [168, 36, 36];

function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `$ ${safe.toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTimeAr(isoDate: string | Date): string {
  const parsed = isoDate instanceof Date ? isoDate : new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';

  const parts = new Intl.DateTimeFormat('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(parsed);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const rawHour = Number(get('hour'));
  const normalizedHour = String(Number.isNaN(rawHour) ? 0 : rawHour % 24).padStart(2, '0');
  return `${get('day')}/${get('month')}/${get('year')} ${normalizedHour}:${get('minute')}`;
}

function formatTimeAr(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '--:--';

  const parts = new Intl.DateTimeFormat('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(parsed);

  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const normalizedHour = String(Number.isNaN(rawHour) ? 0 : rawHour % 24).padStart(2, '0');
  return `${normalizedHour}:${minute}`;
}

function formatIsoDateSlugAr(isoDate: string): string {
  const parsed = new Date(isoDate);
  const target = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  return `${get('year')}-${get('month')}-${get('day')}`;
}

function slugifyTurno(turnoNombre: string): string {
  return (
    turnoNombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'turno'
  );
}

function buildFilename(data: CierreCajaPdfData): string {
  const turnoSlug = slugifyTurno(data.turnoNombre);
  const dateSlug = formatIsoDateSlugAr(data.fechaCierre);
  return `cierre-caja-${turnoSlug}-${dateSlug}.pdf`;
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  return (doc as JsPdfWithAutoTable).lastAutoTable?.finalY ?? fallbackY;
}

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - FOOTER_RESERVED_MM) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionHeading(doc: jsPDF, title: string, y: number): number {
  const safeY = ensureSpace(doc, y, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_INK);
  doc.text(title.toUpperCase(), PAGE_MARGIN_X, safeY);

  doc.setDrawColor(...COLOR_BORDER_STRONG);
  doc.setLineWidth(0.35);
  doc.line(PAGE_MARGIN_X, safeY + 1.6, PAGE_MARGIN_X + CONTENT_WIDTH, safeY + 1.6);

  return safeY + 5;
}

function formatDiferenciaLabel(diferencia: number): string {
  if (Math.abs(diferencia) < 0.009) {
    return 'Sin diferencia ($ 0)';
  }
  if (diferencia > 0) {
    return `Sobrante (+${formatMoney(diferencia)})`;
  }
  return `Faltante (-${formatMoney(Math.abs(diferencia))})`;
}

export function buildCierreCajaPdf(data: CierreCajaPdfData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const rightEdge = pageWidth - PAGE_MARGIN_X;

  // =========================================================================
  // HEADER
  // =========================================================================
  let y = 14;

  // Left: Hotel name + document title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLOR_INK);
  doc.text((data.hotelNombre || 'Hotel').toUpperCase(), PAGE_MARGIN_X, y, {
    maxWidth: CONTENT_WIDTH * 0.56,
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text('COMPROBANTE DE CIERRE DE CAJA', PAGE_MARGIN_X, y + 5.5);

  // Right: Shift, Session ID, Responsible operator
  const sesionRef = `#${(data.cajaSesionId || '').slice(0, 8).toUpperCase() || 'SIN-REF'}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_INK);
  doc.text(`Turno: ${data.turnoNombre}   |   Sesión: ${sesionRef}`, rightEdge, y, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(`Responsable: ${data.cajeroNombre}`, rightEdge, y + 5, {
    align: 'right',
  });

  y += 9;
  doc.setDrawColor(...COLOR_BORDER_STRONG);
  doc.setLineWidth(0.7);
  doc.line(PAGE_MARGIN_X, y, rightEdge, y);
  y += 3.5;

  // Metadata strip: Opening & Closing timestamps
  doc.setFillColor(...COLOR_BG_SUBTLE);
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(PAGE_MARGIN_X, y, CONTENT_WIDTH, 10, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text('APERTURA:', PAGE_MARGIN_X + 3, y + 4);
  doc.text('CIERRE:', PAGE_MARGIN_X + CONTENT_WIDTH / 2 + 3, y + 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_INK);
  doc.text(`${formatDateTimeAr(data.fechaApertura)} hs`, PAGE_MARGIN_X + 3, y + 8);
  doc.text(
    `${formatDateTimeAr(data.fechaCierre)} hs`,
    PAGE_MARGIN_X + CONTENT_WIDTH / 2 + 3,
    y + 8
  );

  y += 15;

  // =========================================================================
  // SECTION 1 — TOTALES POR MEDIO DE PAGO (SEPARADOS)
  // =========================================================================
  y = drawSectionHeading(doc, '1. Totales por Medio de Pago (Separados)', y);

  const netoEfectivo =
    data.saldoInicial + data.totalIngresosEfectivo - data.totalEgresosEfectivo;
  const netoTarjeta = data.totalIngresosTarjeta - data.totalEgresosTarjeta;

  // General summary 4-box bar
  const barBoxGap = 3;
  const barBoxWidth = (CONTENT_WIDTH - barBoxGap * 3) / 4;
  const summaryBoxes = [
    { label: 'TOTAL INGRESOS', value: formatMoney(data.totalIngresos), accent: COLOR_INGRESO },
    { label: 'TOTAL EGRESOS', value: formatMoney(data.totalEgresos), accent: COLOR_EGRESO },
    { label: 'TOTAL EFECTIVO', value: formatMoney(netoEfectivo), accent: COLOR_INK },
    { label: 'TOTAL TARJETA', value: formatMoney(netoTarjeta), accent: COLOR_INK },
  ];

  summaryBoxes.forEach((box, idx) => {
    const bx = PAGE_MARGIN_X + idx * (barBoxWidth + barBoxGap);
    doc.setFillColor(...COLOR_BG_SUBTLE);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(bx, y, barBoxWidth, 12.5, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(box.label, bx + 2.5, y + 4.3);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...box.accent);
    doc.text(box.value, bx + 2.5, y + 10, { maxWidth: barBoxWidth - 5 });
  });

  y += 16;

  // Side-by-side tables: EFECTIVO (left) & TARJETA / NO EFECTIVO (right)
  const colGap = 6;
  const halfWidth = (CONTENT_WIDTH - colGap) / 2; // 88mm each
  const sideStartY = y;

  type SummaryRow = {
    label: string;
    value: string;
    highlight?: boolean;
    bold?: boolean;
  };

  const efectivoRows: SummaryRow[] = [
    { label: 'Saldo inicial', value: formatMoney(data.saldoInicial) },
    { label: 'Total ingresos efectivo', value: `+ ${formatMoney(data.totalIngresosEfectivo)}` },
    { label: 'Total egresos efectivo', value: `- ${formatMoney(data.totalEgresosEfectivo)}` },
    { label: 'Neto efectivo del turno', value: formatMoney(netoEfectivo), bold: true },
  ];

  if (data.montoDeclaradoEfectivo !== undefined) {
    efectivoRows.push({
      label: 'Efectivo físico contado',
      value: formatMoney(data.montoDeclaradoEfectivo),
      bold: true,
    });
  }

  if (data.saldoProximoTurno !== undefined) {
    efectivoRows.push({
      label: 'Saldo dejado (próximo turno)',
      value: formatMoney(data.saldoProximoTurno),
    });
  }

  if (data.efectivoRetiroSobre !== undefined) {
    efectivoRows.push({
      label: 'EFECTIVO A RETIRAR (SOBRE)',
      value: formatMoney(data.efectivoRetiroSobre),
      highlight: true,
      bold: true,
    });
  }

  if (data.mostrarConciliacionSistema && data.montoSistemaEfectivo !== undefined) {
    if (Math.abs(data.montoSistemaEfectivo - netoEfectivo) >= 0.01) {
      efectivoRows.push({
        label: 'Total sistema efectivo',
        value: formatMoney(data.montoSistemaEfectivo),
      });
    }
    if (data.diferenciaEfectivo !== undefined) {
      efectivoRows.push({
        label: 'Diferencia de arqueo',
        value: formatDiferenciaLabel(data.diferenciaEfectivo),
        bold: true,
      });
    }
  }

  const tarjetaRows: SummaryRow[] = [
    { label: 'Total ingresos tarjeta', value: `+ ${formatMoney(data.totalIngresosTarjeta)}` },
    { label: 'Total egresos tarjeta', value: `- ${formatMoney(data.totalEgresosTarjeta)}` },
    { label: 'Neto tarjeta del turno', value: formatMoney(netoTarjeta), bold: true },
  ];

  if (data.totalVouchersTarjetas !== undefined) {
    tarjetaRows.push({
      label: 'Total vouchers / tarjeta declarados',
      value: formatMoney(data.totalVouchersTarjetas),
      highlight: true,
      bold: true,
    });
  }

  autoTable(doc, {
    startY: sideStartY,
    margin: { left: PAGE_MARGIN_X, right: PAGE_MARGIN_X + halfWidth + colGap },
    tableWidth: halfWidth,
    theme: 'grid',
    head: [['EFECTIVO', 'IMPORTE']],
    body: efectivoRows.map((r) => [r.label, r.value]),
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: { top: 2, right: 2.2, bottom: 2, left: 2.2 },
      textColor: COLOR_INK,
      lineColor: COLOR_BORDER,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: COLOR_BG_HEADER,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: halfWidth * 0.62, halign: 'left' },
      1: { cellWidth: halfWidth * 0.38, halign: 'right' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'head' && hookData.column.index === 1) {
        hookData.cell.styles.halign = 'right';
      }
      if (hookData.section === 'body') {
        const meta = efectivoRows[hookData.row.index];
        if (meta?.highlight) {
          hookData.cell.styles.fillColor = COLOR_BG_HIGHLIGHT;
          hookData.cell.styles.fontStyle = 'bold';
          hookData.cell.styles.lineColor = COLOR_BORDER_STRONG;
        } else if (meta?.bold) {
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  const leftFinalY = getLastTableY(doc, sideStartY + 30);

  autoTable(doc, {
    startY: sideStartY,
    margin: { left: PAGE_MARGIN_X + halfWidth + colGap, right: PAGE_MARGIN_X },
    tableWidth: halfWidth,
    theme: 'grid',
    head: [['TARJETA / NO EFECTIVO', 'IMPORTE']],
    body: tarjetaRows.map((r) => [r.label, r.value]),
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: { top: 2, right: 2.2, bottom: 2, left: 2.2 },
      textColor: COLOR_INK,
      lineColor: COLOR_BORDER,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: COLOR_BG_HEADER,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: halfWidth * 0.62, halign: 'left' },
      1: { cellWidth: halfWidth * 0.38, halign: 'right' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'head' && hookData.column.index === 1) {
        hookData.cell.styles.halign = 'right';
      }
      if (hookData.section === 'body') {
        const meta = tarjetaRows[hookData.row.index];
        if (meta?.highlight) {
          hookData.cell.styles.fillColor = COLOR_BG_HIGHLIGHT;
          hookData.cell.styles.fontStyle = 'bold';
          hookData.cell.styles.lineColor = COLOR_BORDER_STRONG;
        } else if (meta?.bold) {
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  const rightFinalY = getLastTableY(doc, sideStartY + 25);
  y = Math.max(leftFinalY, rightFinalY) + 7;

  // =========================================================================
  // SECTION 2 — DESGLOSE FÍSICO DE BILLETES (optional)
  // =========================================================================
  let sectionNumber = 2;
  const billetesActivos = (data.billetes || []).filter((b) => b.cantidad > 0);

  if (billetesActivos.length > 0) {
    y = drawSectionHeading(doc, `${sectionNumber}. Desglose Físico de Billetes`, y);
    sectionNumber += 1;

    const totalBilletes = billetesActivos.reduce(
      (sum, item) => sum + item.denominacion * item.cantidad,
      0
    );

    autoTable(doc, {
      startY: y,
      margin: { left: PAGE_MARGIN_X, right: PAGE_MARGIN_X, bottom: FOOTER_RESERVED_MM },
      theme: 'grid',
      head: [['Denominación', 'Cantidad', 'Subtotal']],
      body: billetesActivos.map((item) => [
        formatMoney(item.denominacion),
        String(item.cantidad),
        formatMoney(item.denominacion * item.cantidad),
      ]),
      foot: [['Total efectivo físico contado', '', formatMoney(totalBilletes)]],
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: { top: 1.8, right: 2.5, bottom: 1.8, left: 2.5 },
        textColor: COLOR_INK,
        lineColor: COLOR_BORDER,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: COLOR_BG_SUBTLE,
        textColor: COLOR_INK,
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: COLOR_BG_HIGHLIGHT,
        textColor: COLOR_INK,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'left', cellWidth: 62 },
        1: { halign: 'center', cellWidth: 50 },
        2: { halign: 'right', cellWidth: 70 },
      },
      didParseCell: (hookData) => {
        if (hookData.section === 'head' || hookData.section === 'foot') {
          if (hookData.column.index === 1) hookData.cell.styles.halign = 'center';
          if (hookData.column.index === 2) hookData.cell.styles.halign = 'right';
        }
      },
    });

    y = getLastTableY(doc, y + 20) + 7;
  }

  // =========================================================================
  // SECTION 3 — DETALLE DE MOVIMIENTOS DEL TURNO (INGRESOS Y EGRESOS)
  // =========================================================================
  y = drawSectionHeading(
    doc,
    `${sectionNumber}. Detalle de Movimientos del Turno (${data.movimientos.length})`,
    y
  );
  sectionNumber += 1;

  const hasMovimientos = data.movimientos.length > 0;

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN_X, right: PAGE_MARGIN_X, bottom: FOOTER_RESERVED_MM },
    showHead: 'everyPage',
    theme: 'grid',
    head: [['Hora', 'Tipo', 'Concepto', 'Hab.', 'Medio', 'Importe']],
    body: hasMovimientos
      ? data.movimientos.map((mov) => [
          mov.horaStr || '--:--',
          mov.tipo === 'EGRESO' ? 'Egreso' : 'Ingreso',
          mov.concepto,
          mov.habitacionNumero ? `Hab. ${mov.habitacionNumero}` : '—',
          mov.medioPago,
          `${mov.tipo === 'EGRESO' ? '-' : '+'}${formatMoney(mov.importe)}`,
        ])
      : [
          [
            {
              content: 'Sin movimientos registrados en el turno.',
              colSpan: 6,
              styles: { halign: 'center', fontStyle: 'italic', textColor: COLOR_MUTED },
            },
          ],
        ],
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: { top: 2, right: 2, bottom: 2, left: 2 },
      textColor: COLOR_INK,
      lineColor: COLOR_BORDER,
      lineWidth: 0.2,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: COLOR_BG_HEADER,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.8,
    },
    alternateRowStyles: {
      fillColor: [250, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 18, halign: 'left' },
      2: { cellWidth: 78, halign: 'left' },
      3: { cellWidth: 18, halign: 'center' },
      4: { cellWidth: 26, halign: 'left' },
      5: { cellWidth: 28, halign: 'right' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'head') {
        if (hookData.column.index === 0 || hookData.column.index === 3) {
          hookData.cell.styles.halign = 'center';
        }
        if (hookData.column.index === 5) {
          hookData.cell.styles.halign = 'right';
        }
      }
      if (hookData.section === 'body' && hasMovimientos) {
        const mov = data.movimientos[hookData.row.index];
        if (!mov) return;
        if (hookData.column.index === 1 || hookData.column.index === 5) {
          hookData.cell.styles.fontStyle = 'bold';
          hookData.cell.styles.textColor =
            mov.tipo === 'EGRESO' ? COLOR_EGRESO : COLOR_INGRESO;
        }
      }
    },
  });

  y = getLastTableY(doc, y + 18) + 7;

  // =========================================================================
  // SECTION 4 — PASE DE POSTA (Habitaciones activas al cierre, optional)
  // =========================================================================
  const pasePosta = data.pasePosta || [];
  if (pasePosta.length > 0) {
    y = drawSectionHeading(
      doc,
      `${sectionNumber}. Pase de Posta — Habitaciones Activas al Cierre (${pasePosta.length})`,
      y
    );
    sectionNumber += 1;

    const totalSaldoPendiente = pasePosta.reduce(
      (sum, item) => sum + (Number(item.saldo_pendiente) || 0),
      0
    );

    autoTable(doc, {
      startY: y,
      margin: { left: PAGE_MARGIN_X, right: PAGE_MARGIN_X, bottom: FOOTER_RESERVED_MM },
      showHead: 'everyPage',
      theme: 'grid',
      head: [['Habitación', 'Categoría', 'Ingreso', 'Vencimiento est.', 'Saldo pendiente']],
      body: pasePosta.map((item) => [
        `Hab. ${item.habitacion_numero}`,
        item.categoria,
        `${formatTimeAr(item.fecha_ingreso)} hs`,
        `${formatTimeAr(item.fecha_vencimiento_estimada)} hs`,
        formatMoney(Number(item.saldo_pendiente) || 0),
      ]),
      foot: [['Total saldo pendiente traspasado', '', '', '', formatMoney(totalSaldoPendiente)]],
      styles: {
        font: 'helvetica',
        fontSize: 7.8,
        cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
        textColor: COLOR_INK,
        lineColor: COLOR_BORDER,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: COLOR_BG_SUBTLE,
        textColor: COLOR_INK,
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: COLOR_BG_HIGHLIGHT,
        textColor: COLOR_INK,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 28, halign: 'left', fontStyle: 'bold' },
        1: { cellWidth: 58, halign: 'left' },
        2: { cellWidth: 28, halign: 'center' },
        3: { cellWidth: 32, halign: 'center' },
        4: { cellWidth: 36, halign: 'right' },
      },
      didParseCell: (hookData) => {
        if (hookData.section === 'head' || hookData.section === 'foot') {
          if (hookData.column.index === 2 || hookData.column.index === 3) {
            hookData.cell.styles.halign = 'center';
          }
          if (hookData.column.index === 4) {
            hookData.cell.styles.halign = 'right';
          }
        }
      },
    });

    y = getLastTableY(doc, y + 18) + 7;
  }

  // =========================================================================
  // SECTION 5 — OBSERVACIONES DEL CIERRE (optional)
  // =========================================================================
  const observacionesLimpias = (data.observaciones || '').trim();
  if (observacionesLimpias.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const wrappedLines = doc.splitTextToSize(
      observacionesLimpias,
      CONTENT_WIDTH - 6
    ) as string[];
    const boxHeight = Math.max(10, wrappedLines.length * 4.2 + 5);

    y = ensureSpace(doc, y, boxHeight + 12);
    y = drawSectionHeading(doc, `${sectionNumber}. Observaciones del Cierre`, y);
    sectionNumber += 1;

    doc.setFillColor(...COLOR_BG_SUBTLE);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(PAGE_MARGIN_X, y, CONTENT_WIDTH, boxHeight, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLOR_INK);
    doc.text(wrappedLines, PAGE_MARGIN_X + 3, y + 4.5);

    y += boxHeight + 7;
  }

  // =========================================================================
  // SECTION 6 — FIRMAS (kept together; add page if remaining height < 32mm)
  // =========================================================================
  const remainingHeight = pageHeight - FOOTER_RESERVED_MM - y;
  if (remainingHeight < 32) {
    doc.addPage();
    y = 22;
  }

  const sigTopY = y + 14;
  const sigWidth = 74;
  const leftSigStart = PAGE_MARGIN_X + 6;
  const rightSigStart = rightEdge - sigWidth - 6;

  doc.setDrawColor(...COLOR_BORDER_STRONG);
  doc.setLineWidth(0.35);
  doc.line(leftSigStart, sigTopY, leftSigStart + sigWidth, sigTopY);
  doc.line(rightSigStart, sigTopY, rightSigStart + sigWidth, sigTopY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_INK);
  doc.text('Firma Responsable Saliente', leftSigStart + sigWidth / 2, sigTopY + 4.5, {
    align: 'center',
  });
  doc.text('Firma Control / Recepción', rightSigStart + sigWidth / 2, sigTopY + 4.5, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(data.cajeroNombre || 'Operador', leftSigStart + sigWidth / 2, sigTopY + 8.5, {
    align: 'center',
  });
  doc.text('Aclaración y DNI', rightSigStart + sigWidth / 2, sigTopY + 8.5, {
    align: 'center',
  });

  // =========================================================================
  // PAGE FOOTERS (every page)
  // =========================================================================
  const generatedLabel = `Generado el ${formatDateTimeAr(new Date())} hs`;
  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    const footerLineY = pageHeight - 12;

    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.25);
    doc.line(PAGE_MARGIN_X, footerLineY, rightEdge, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(generatedLabel, PAGE_MARGIN_X, footerLineY + 4.5);
    doc.text(`Página ${page} de ${totalPages}`, rightEdge, footerLineY + 4.5, {
      align: 'right',
    });
  }

  return doc;
}

export function openCierreCajaPdf(data: CierreCajaPdfData): OpenCierreCajaPdfResult {
  const doc = buildCierreCajaPdf(data);
  const filename = buildFilename(data);

  const blob = new Blob([doc.output('arraybuffer')], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');

  if (!win) {
    URL.revokeObjectURL(url);
    doc.save(filename);
    return { opened: false, downloaded: true, filename };
  }

  try {
    win.opener = null;
  } catch {
    // Ignore cross-context opener restriction
  }

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);

  return { opened: true, downloaded: false, filename };
}

export function downloadCierreCajaPdf(data: CierreCajaPdfData): string {
  const doc = buildCierreCajaPdf(data);
  const filename = buildFilename(data);
  doc.save(filename);
  return filename;
}
