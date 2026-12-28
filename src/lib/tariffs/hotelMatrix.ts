import type {
  EsquemaTarifa,
  EsquemaTarifaSwinger,
  MatrizTarifaCategoria,
  MatrizTarifaSwinger,
} from '@/types';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';

export const TRAMOS_L_J = [90, 180, 270, 360, 450, 540] as const;
export const TRAMOS_V_D_F = [60, 90, 120, 180, 240, 300, 360] as const;
export const TRAMOS_SWINGER = [90, 120, 180] as const;

export const DEFAULT_MATRIZ_TARIFAS: MatrizTarifaCategoria[] = [
  {
    id: 'cat-estandar',
    categoria: 'Estándar',
    preciosLJ: {
      90: 13500,
      180: 21500,
      270: 29000,
      360: 35000,
      450: 39500,
      540: 42075,
    },
    preciosVDF: {
      60: 13500,
      90: 16500,
      120: 21500,
      180: 29000,
      240: 35000,
      300: 39500,
      360: 42000,
    },
  },
  {
    id: 'cat-tematica',
    categoria: 'Temática',
    preciosLJ: {
      90: 14500,
      180: 23000,
      270: 31000,
      360: 39000,
      450: 42000,
      540: 44625,
    },
    preciosVDF: {
      60: 14500,
      90: 18000,
      120: 23000,
      180: 31000,
      240: 39000,
      300: 42000,
      360: 48000,
    },
  },
  {
    id: 'cat-superior',
    categoria: 'Superior',
    preciosLJ: {
      90: 16500,
      180: 26000,
      270: 34000,
      360: 47000,
      450: 50000,
      540: 51000,
    },
    preciosVDF: {
      60: 16500,
      90: 21500,
      120: 26000,
      180: 34000,
      240: 47000,
      300: 50000,
      360: 51000,
    },
  },
  {
    id: 'cat-zen',
    categoria: 'Zen',
    preciosLJ: {
      90: 19000,
      180: 28000,
      270: 37000,
      360: 50000,
      450: 53000,
      540: 56100,
    },
    preciosVDF: {
      60: 19000,
      90: 25000,
      120: 28000,
      180: 37000,
      240: 50000,
      300: 53000,
      360: 56000,
    },
  },
  {
    id: 'cat-premium',
    categoria: 'Premium',
    preciosLJ: {
      90: 20500,
      180: 30000,
      270: 40000,
      360: 55000,
      450: 58000,
      540: 62475,
    },
    preciosVDF: {
      60: 20500,
      90: 27000,
      120: 30000,
      180: 40000,
      240: 55000,
      300: 58000,
      360: 62500,
    },
  },
];

export const DEFAULT_MATRIZ_SWINGER: MatrizTarifaSwinger[] = [
  {
    id: 'swinger-2p',
    esquema: 'SWINGER_2P',
    personasLabel: '2 Personas',
    personasMin: 2,
    personasMax: 2,
    precios: {
      90: 33000,
      120: 35000,
      180: 42000,
    },
  },
  {
    id: 'swinger-3p',
    esquema: 'SWINGER_3P',
    personasLabel: '3 Personas',
    personasMin: 3,
    personasMax: 3,
    precios: {
      90: 38000,
      120: 44000,
      180: 53000,
    },
  },
  {
    id: 'swinger-4p',
    esquema: 'SWINGER_4P',
    personasLabel: '4 Personas',
    personasMin: 4,
    personasMax: 4,
    precios: {
      90: 52000,
      120: 50000,
      180: 60000,
    },
  },
  {
    id: 'swinger-5-6p',
    esquema: 'SWINGER_5_6P',
    personasLabel: '5 a 6 Personas',
    personasMin: 5,
    personasMax: 6,
    precios: {
      90: 58000,
      120: 60000,
      180: 70000,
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

const ARGENTINA_WEEKDAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
  weekday: 'short',
});

export function detectEsquemaHoy(esFeriadoHoy: boolean, date: Date = new Date()): 'L_J' | 'V_D_F' {
  if (esFeriadoHoy) return 'V_D_F';

  const weekday = ARGENTINA_WEEKDAY_FORMATTER.format(date);

  if (weekday === 'Fri' || weekday === 'Sat' || weekday === 'Sun') {
    return 'V_D_F';
  }

  return 'L_J';
}

export function isSwingerEsquema(
  esquema: EsquemaTarifa | string | null | undefined
): esquema is EsquemaTarifaSwinger {
  return (
    esquema === 'SWINGER_2P' ||
    esquema === 'SWINGER_3P' ||
    esquema === 'SWINGER_4P' ||
    esquema === 'SWINGER_5_6P'
  );
}

export function getEsquemaLabel(esquema: EsquemaTarifa): string {
  switch (esquema) {
    case 'V_D_F':
      return 'Viernes, Sábado, Domingo y Feriados';
    case 'L_J':
      return 'Lunes a Jueves';
    case 'SWINGER_2P':
      return 'Swinger Lunes a Lunes (2 Personas)';
    case 'SWINGER_3P':
      return 'Swinger Lunes a Lunes (3 Personas)';
    case 'SWINGER_4P':
      return 'Swinger Lunes a Lunes (4 Personas)';
    case 'SWINGER_5_6P':
      return 'Swinger Lunes a Lunes (5 a 6 Personas)';
    default:
      return 'Lunes a Jueves';
  }
}

function normalizeName(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function isSwingerCategory(categoryName: string): boolean {
  return normalizeName(categoryName).includes('swinger');
}

export function findTarifaSwinger(
  matrizSwinger: MatrizTarifaSwinger[] | undefined,
  esquema?: EsquemaTarifa | string | null
): MatrizTarifaSwinger {
  const list =
    matrizSwinger && matrizSwinger.length > 0 ? matrizSwinger : DEFAULT_MATRIZ_SWINGER;

  if (isSwingerEsquema(esquema)) {
    const match = list.find((row) => row.esquema === esquema);
    if (match) return match;
  }

  return list.find((row) => row.esquema === 'SWINGER_2P') || list[0];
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

  if (target.includes('kamasutra')) {
    return list.find((c) => normalizeName(c.categoria) === 'zen') || list[0];
  }

  const defaultExact = DEFAULT_MATRIZ_TARIFAS.find(
    (c) => normalizeName(c.categoria) === target
  );
  if (defaultExact) return defaultExact;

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
  matrizSwinger?: MatrizTarifaSwinger[];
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
    matrizSwinger,
    duracionContratadaMin,
    minutosTranscurridos,
    toleranciaMinutos,
    precioContratadoFallback,
  } = input;

  const isSwinger = isSwingerEsquema(esquema) || isSwingerCategory(categoriaNombre);

  let tramos: readonly number[];
  let preciosMapa: Record<number, number>;
  let esquemaEfectivo: EsquemaTarifa;
  let categoriaTarifa: string;

  if (isSwinger) {
    const swingerRow = findTarifaSwinger(matrizSwinger, esquema);
    tramos = TRAMOS_SWINGER;
    preciosMapa = swingerRow.precios;
    esquemaEfectivo = swingerRow.esquema;
    categoriaTarifa = `Swinger — ${swingerRow.personasLabel}`;
  } else {
    tramos = esquema === 'V_D_F' ? TRAMOS_V_D_F : TRAMOS_L_J;
    const tarifaCategoria = findTarifaCategoria(matriz, categoriaNombre);
    preciosMapa =
      esquema === 'V_D_F' ? tarifaCategoria.preciosVDF : tarifaCategoria.preciosLJ;
    esquemaEfectivo = esquema;
    categoriaTarifa = tarifaCategoria.categoria;
  }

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
      esquema: esquemaEfectivo,
      categoriaTarifa,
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
      esquema: esquemaEfectivo,
      categoriaTarifa,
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
    esquema: esquemaEfectivo,
    categoriaTarifa,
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
