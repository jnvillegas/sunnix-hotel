import type { EsquemaTarifa, MatrizTarifaCategoria } from '@/types';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';

export const TRAMOS_L_J = [90, 180, 270, 360, 450, 540] as const;
export const TRAMOS_V_D_F = [60, 90, 120, 180, 240, 300, 360] as const;

export const DEFAULT_MATRIZ_TARIFAS: MatrizTarifaCategoria[] = [
  {
    id: 'cat-estandar',
    categoria: 'Estándar',
    preciosLJ: {
      90: 11000,
      180: 18000,
      270: 26000,
      360: 32000,
      450: 35000,
      540: 42000,
    },
    preciosVDF: {
      60: 11000,
      90: 14000,
      120: 18000,
      180: 26000,
      240: 32000,
      300: 35000,
      360: 42000,
    },
  },
  {
    id: 'cat-tematica',
    categoria: 'Temática',
    preciosLJ: {
      90: 12000,
      180: 20000,
      270: 27000,
      360: 35000,
      450: 38000,
      540: 45000,
    },
    preciosVDF: {
      60: 12000,
      90: 16000,
      120: 20000,
      180: 27000,
      240: 35000,
      300: 38000,
      360: 45000,
    },
  },
  {
    id: 'cat-superior',
    categoria: 'Superior',
    preciosLJ: {
      90: 13500,
      180: 22000,
      270: 29000,
      360: 40000,
      450: 43000,
      540: 50000,
    },
    preciosVDF: {
      60: 13500,
      90: 18000,
      120: 22000,
      180: 29000,
      240: 40000,
      300: 43000,
      360: 50000,
    },
  },
  {
    id: 'cat-zen',
    categoria: 'Zen',
    preciosLJ: {
      90: 16000,
      180: 24000,
      270: 29000,
      360: 40000,
      450: 43000,
      540: 50000,
    },
    preciosVDF: {
      60: 16000,
      90: 20000,
      120: 24000,
      180: 29000,
      240: 40000,
      300: 43000,
      360: 50000,
    },
  },
  {
    id: 'cat-premium',
    categoria: 'Premium',
    preciosLJ: {
      90: 17500,
      180: 26000,
      270: 33000,
      360: 44000,
      450: 47000,
      540: 55000,
    },
    preciosVDF: {
      60: 17500,
      90: 22000,
      120: 26000,
      180: 33000,
      240: 44000,
      300: 47000,
      360: 55000,
    },
  },
];

export function formatDuracionMinutos(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (resto === 30) {
    return `${horas}½ h`;
  }
  if (resto === 0) {
    return `${horas} h`;
  }
  return `${horas} h ${resto} min`;
}

export function detectEsquemaHoy(esFeriadoHoy: boolean, date: Date = new Date()): EsquemaTarifa {
  if (esFeriadoHoy) return 'V_D_F';

  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    weekday: 'short',
  }).format(date);

  if (weekday === 'Fri' || weekday === 'Sat' || weekday === 'Sun') {
    return 'V_D_F';
  }

  return 'L_J';
}

export function getEsquemaLabel(esquema: EsquemaTarifa): string {
  return esquema === 'V_D_F'
    ? 'Viernes, Sábado, Domingo y Feriados'
    : 'Lunes a Jueves';
}

function normalizeName(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function findTarifaCategoria(
  matriz: MatrizTarifaCategoria[] | undefined,
  categoryName: string
): MatrizTarifaCategoria {
  const list = matriz && matriz.length > 0 ? matriz : DEFAULT_MATRIZ_TARIFAS;
  const target = normalizeName(categoryName);

  const exact = list.find((c) => normalizeName(c.categoria) === target);
  if (exact) return exact;

  const partial = list.find(
    (c) => target.includes(normalizeName(c.categoria)) || normalizeName(c.categoria).includes(target)
  );
  if (partial) return partial;

  if (target.includes('standard')) {
    return list.find((c) => normalizeName(c.categoria) === 'estandar') || list[0];
  }

  return list[0];
}

export interface TramoDisponibleOption {
  minutos: number;
  etiqueta: string;
  precio: number;
}

export interface MatrixCheckoutPricingInput {
  categoriaNombre: string;
  esquema: EsquemaTarifa;
  matriz?: MatrizTarifaCategoria[];
  duracionContratadaMin: number;
  minutosTranscurridos: number;
  toleranciaMinutos?: number;
  precioContratadoFallback?: number;
}

export interface MatrixCheckoutPricingResult {
  esquema: EsquemaTarifa;
  categoriaTarifa: string;
  toleranciaMinutos: number;
  minutosTranscurridos: number;
  tramoContratadoMin: number;
  tramoAplicadoMin: number;
  precioContratado: number;
  precioAplicado: number;
  recargoExcedente: number;
  excedioTolerancia: boolean;
  minutosExcedidos: number;
  excedeTramoMaximo: boolean;
  etiquetaTramoContratado: string;
  etiquetaTramoAplicado: string;
  tramosDisponibles: TramoDisponibleOption[];
}

/**
 * Pure, deterministic matrix-based checkout pricing calculation.
 *
 * Rules:
 * - If elapsed minutes <= contracted slot + tolerance: no surcharge; applied slot equals contracted slot.
 * - If elapsed minutes > contracted slot + tolerance:
 *   - Compute effective minutes = elapsed minutes - tolerance.
 *   - If effective minutes <= max slot: step up to the smallest slot in the scheme >= effective minutes
 *     (and strictly > contracted slot).
 *   - If effective minutes > max slot: compute full max-slot cycles plus the smallest slot covering
 *     any remaining minutes, using only prices from the same category/scheme matrix.
 */
export function calculateMatrixCheckoutPricing(
  input: MatrixCheckoutPricingInput
): MatrixCheckoutPricingResult {
  const {
    categoriaNombre,
    esquema,
    matriz,
    duracionContratadaMin,
    minutosTranscurridos,
    toleranciaMinutos,
    precioContratadoFallback,
  } = input;

  const tramos: readonly number[] = esquema === 'V_D_F' ? TRAMOS_V_D_F : TRAMOS_L_J;
  const tarifaCategoria = findTarifaCategoria(matriz, categoriaNombre);
  const preciosMapa =
    esquema === 'V_D_F' ? tarifaCategoria.preciosVDF : tarifaCategoria.preciosLJ;
  const maxTramo = tramos[tramos.length - 1];

  const tolerancia =
    typeof toleranciaMinutos === 'number' && Number.isFinite(toleranciaMinutos) && toleranciaMinutos >= 0
      ? Math.floor(toleranciaMinutos)
      : 15;

  const transcurridos = Math.max(0, Math.floor(minutosTranscurridos));
  const tramoContratadoMin =
    Number.isFinite(duracionContratadaMin) && duracionContratadaMin > 0
      ? Math.floor(duracionContratadaMin)
      : tramos[0];

  const tramosDisponibles: TramoDisponibleOption[] = tramos.map((min) => ({
    minutos: min,
    etiqueta: formatDuracionMinutos(min),
    precio: preciosMapa[min] ?? 0,
  }));

  const precioMatrizContratado = preciosMapa[tramoContratadoMin];
  const precioContratado =
    typeof precioMatrizContratado === 'number' && precioMatrizContratado > 0
      ? precioMatrizContratado
      : typeof precioContratadoFallback === 'number' && precioContratadoFallback > 0
      ? precioContratadoFallback
      : preciosMapa[tramos[0]] ?? Object.values(preciosMapa)[0] ?? 0;

  const etiquetaTramoContratado = formatDuracionMinutos(tramoContratadoMin);
  const limiteConTolerancia = tramoContratadoMin + tolerancia;
  const excedioTolerancia = transcurridos > limiteConTolerancia;
  const minutosExcedidos = excedioTolerancia ? transcurridos - tramoContratadoMin : 0;

  if (!excedioTolerancia) {
    return {
      esquema,
      categoriaTarifa: tarifaCategoria.categoria,
      toleranciaMinutos: tolerancia,
      minutosTranscurridos: transcurridos,
      tramoContratadoMin,
      tramoAplicadoMin: tramoContratadoMin,
      precioContratado,
      precioAplicado: precioContratado,
      recargoExcedente: 0,
      excedioTolerancia: false,
      minutosExcedidos: 0,
      excedeTramoMaximo: false,
      etiquetaTramoContratado,
      etiquetaTramoAplicado: etiquetaTramoContratado,
      tramosDisponibles,
    };
  }

  const minutosEfectivos = transcurridos - tolerancia;
  const nextSlot =
    minutosEfectivos <= maxTramo
      ? tramos.find((t) => t >= minutosEfectivos && t > tramoContratadoMin)
      : undefined;

  if (nextSlot !== undefined) {
    const precioAplicado = preciosMapa[nextSlot] ?? precioContratado;
    return {
      esquema,
      categoriaTarifa: tarifaCategoria.categoria,
      toleranciaMinutos: tolerancia,
      minutosTranscurridos: transcurridos,
      tramoContratadoMin,
      tramoAplicadoMin: nextSlot,
      precioContratado,
      precioAplicado,
      recargoExcedente: Math.max(0, precioAplicado - precioContratado),
      excedioTolerancia: true,
      minutosExcedidos,
      excedeTramoMaximo: false,
      etiquetaTramoContratado,
      etiquetaTramoAplicado: formatDuracionMinutos(nextSlot),
      tramosDisponibles,
    };
  }

  const ciclosCompletos = Math.max(1, Math.floor(minutosEfectivos / maxTramo));
  const restoMinutos = minutosEfectivos % maxTramo;
  const precioMaxTramo = preciosMapa[maxTramo] ?? precioContratado;

  let tramoRestoMin = 0;
  let precioResto = 0;
  if (restoMinutos > 0) {
    const slotResto = tramos.find((t) => t >= restoMinutos) ?? maxTramo;
    tramoRestoMin = slotResto;
    precioResto = preciosMapa[slotResto] ?? precioMaxTramo;
  }

  const tramoAplicadoMin = ciclosCompletos * maxTramo + tramoRestoMin;
  const precioAplicado = ciclosCompletos * precioMaxTramo + precioResto;
  const etiquetaTramoAplicado =
    restoMinutos > 0
      ? `${ciclosCompletos}× ${formatDuracionMinutos(maxTramo)} + ${formatDuracionMinutos(tramoRestoMin)}`
      : `${ciclosCompletos}× ${formatDuracionMinutos(maxTramo)}`;

  return {
    esquema,
    categoriaTarifa: tarifaCategoria.categoria,
    toleranciaMinutos: tolerancia,
    minutosTranscurridos: transcurridos,
    tramoContratadoMin,
    tramoAplicadoMin,
    precioContratado,
    precioAplicado,
    recargoExcedente: Math.max(0, precioAplicado - precioContratado),
    excedioTolerancia: true,
    minutosExcedidos,
    excedeTramoMaximo: true,
    etiquetaTramoContratado,
    etiquetaTramoAplicado,
    tramosDisponibles,
  };
}
