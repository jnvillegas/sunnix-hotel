import type { TurnoLaboral } from '@/types';

export type WorkShiftId = 'MANANA' | 'TARDE' | 'NOCHE';

export interface WorkShiftDefinition {
  id: WorkShiftId;
  nombre: TurnoLaboral;
  inicio: string;
  fin: string;
  horario: string;
  startHour: number;
  endHour: number;
}

export const DEFAULT_WORK_SHIFT_TIMEZONE = 'America/Argentina/Buenos_Aires';

export const WORK_SHIFTS: readonly WorkShiftDefinition[] = [
  {
    id: 'MANANA',
    nombre: 'Mañana',
    inicio: '07:00',
    fin: '15:00',
    horario: '07:00 - 15:00',
    startHour: 7,
    endHour: 15,
  },
  {
    id: 'TARDE',
    nombre: 'Tarde',
    inicio: '15:00',
    fin: '23:00',
    horario: '15:00 - 23:00',
    startHour: 15,
    endHour: 23,
  },
  {
    id: 'NOCHE',
    nombre: 'Noche',
    inicio: '23:00',
    fin: '07:00',
    horario: '23:00 - 07:00',
    startHour: 23,
    endHour: 7,
  },
] as const;

const SHIFTS_BY_ID: Record<WorkShiftId, WorkShiftDefinition> = {
  MANANA: WORK_SHIFTS[0],
  TARDE: WORK_SHIFTS[1],
  NOCHE: WORK_SHIFTS[2],
};

const SHIFTS_BY_NAME: Record<TurnoLaboral, WorkShiftDefinition> = {
  Mañana: WORK_SHIFTS[0],
  Tarde: WORK_SHIFTS[1],
  Noche: WORK_SHIFTS[2],
};

const SHIFT_ORDER: Record<WorkShiftId, number> = {
  MANANA: 0,
  TARDE: 1,
  NOCHE: 2,
};

export function isWorkShiftId(value: string): value is WorkShiftId {
  return value === 'MANANA' || value === 'TARDE' || value === 'NOCHE';
}

export function getShiftById(id: WorkShiftId): WorkShiftDefinition {
  return SHIFTS_BY_ID[id];
}

export function getShiftByName(nombre: TurnoLaboral): WorkShiftDefinition {
  return SHIFTS_BY_NAME[nombre];
}

const shiftHourFormattersByTimeZone = new Map<string, Intl.DateTimeFormat>();

function getShiftHourFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = shiftHourFormattersByTimeZone.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      hourCycle: 'h23',
    });
    shiftHourFormattersByTimeZone.set(timeZone, formatter);
  }
  return formatter;
}

export function getCurrentShift(
  date: Date = new Date(),
  timeZone: string = DEFAULT_WORK_SHIFT_TIMEZONE
): WorkShiftDefinition {
  const parts = getShiftHourFormatter(timeZone).formatToParts(date);

  const hourPart = parts.find((part) => part.type === 'hour');
  const parsedHour = Number(hourPart?.value ?? 0);
  const hour = Number.isNaN(parsedHour) ? 0 : parsedHour % 24;

  if (hour >= 7 && hour < 15) {
    return SHIFTS_BY_ID.MANANA;
  }

  if (hour >= 15 && hour < 23) {
    return SHIFTS_BY_ID.TARDE;
  }

  return SHIFTS_BY_ID.NOCHE;
}

export function formatShiftOptionLabel(shift: WorkShiftDefinition): string {
  return `${shift.nombre} (${shift.horario})`;
}

export function getShiftStatusRelativeTo(
  shiftId: WorkShiftId,
  activeShiftId: WorkShiftId
): 'CERRADO' | 'ABIERTO' | 'PENDIENTE' {
  const shiftIndex = SHIFT_ORDER[shiftId];
  const activeIndex = SHIFT_ORDER[activeShiftId];

  if (shiftIndex < activeIndex) {
    return 'CERRADO';
  }

  if (shiftIndex === activeIndex) {
    return 'ABIERTO';
  }

  return 'PENDIENTE';
}
