'use server';

import { createClient } from '@/lib/supabase/server';
import { requireOperatorSession } from '@/lib/auth/sessionGuard';
import {
  WORK_SHIFTS,
  getShiftByName,
  type WorkShiftId,
} from '@/lib/shifts/workShifts';
import type {
  PersonalInfoData,
  PersonalInfoItem,
  PersonalKPIData,
  PersonalPorCargoItem,
  PersonalPorTurnoItem,
  RolColaborador,
  RolUsuario,
} from '@/types';

const SHIFT_COLORS: Record<WorkShiftId, string> = {
  MANANA: '#10b981',
  TARDE: '#2563eb',
  NOCHE: '#a855f7',
};

const AVATAR_POOL = [
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
];

function mapRolUsuarioToCargo(rol: RolUsuario | string): RolColaborador {
  switch (rol) {
    case 'ADMIN':
    case 'SUPERVISOR':
      return 'Encargada';
    case 'MUCAMA':
      return 'Mucama';
    case 'RECEPCIONISTA':
    default:
      return 'Recepcionista';
  }
}

function buildPersonalInfoResponse(empleados: PersonalInfoItem[]): PersonalInfoData {
  const total = empleados.length;
  const encargadas = empleados.filter((e) => e.cargo === 'Encargada').length;
  const recepcionistas = empleados.filter((e) => e.cargo === 'Recepcionista').length;
  const mucamas = empleados.filter((e) => e.cargo === 'Mucama').length;

  const kpis: PersonalKPIData = {
    total,
    encargadas,
    recepcionistas,
    mucamas,
  };

  const toPct = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

  const personalPorCargo: PersonalPorCargoItem[] = [
    {
      cargo: 'Encargada',
      cantidad: encargadas,
      porcentaje: toPct(encargadas),
      color: '#2563eb',
    },
    {
      cargo: 'Recepcionista',
      cantidad: recepcionistas,
      porcentaje: toPct(recepcionistas),
      color: '#10b981',
    },
    {
      cargo: 'Mucama',
      cantidad: mucamas,
      porcentaje: toPct(mucamas),
      color: '#ec4899',
    },
  ];

  const personalPorTurno: PersonalPorTurnoItem[] = WORK_SHIFTS.map((shift) => ({
    turnoNombre: shift.nombre,
    horario: shift.horario,
    cantidad: empleados.filter((e) => e.turno === shift.nombre).length,
    color: SHIFT_COLORS[shift.id],
  }));

  return {
    kpis,
    empleados,
    personalPorCargo,
    personalPorTurno,
  };
}

export async function getInformacionPersonalAction(): Promise<PersonalInfoData> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR'],
  });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('perfiles')
      .select('id, nombre_completo, rol, activo, created_at')
      .order('nombre_completo', { ascending: true });

    if (error || !data) {
      return buildPersonalInfoResponse([]);
    }

    const defaultShift = getShiftByName('Mañana');
    const empleados: PersonalInfoItem[] = data.map((row, idx) => ({
      id: row.id,
      nombreCompleto: row.nombre_completo,
      avatarUrl: AVATAR_POOL[idx % AVATAR_POOL.length],
      dni: '—',
      telefono: '—',
      cargo: mapRolUsuarioToCargo(row.rol),
      turno: defaultShift.nombre,
      horarioProgramado: defaultShift.horario,
      activo: row.activo !== false,
    }));

    return buildPersonalInfoResponse(empleados);
  } catch (err) {
    console.error('Error loading staff information:', err);
    return buildPersonalInfoResponse([]);
  }
}
