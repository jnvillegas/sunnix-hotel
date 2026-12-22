'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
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

const AVATARS = {
  maria: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
  carlos: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
  ana: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
  lucia: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=300&q=80',
  sofia: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
  martin: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  valentina: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  daniela: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
  federico: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  camila: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80',
};

const AVATAR_POOL = Object.values(AVATARS);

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

function getDemoEmpleados(): PersonalInfoItem[] {
  return [
    {
      id: 'emp-01',
      nombreCompleto: 'María López',
      avatarUrl: AVATARS.maria,
      dni: '32.456.789',
      telefono: '+54 9 11 4521-8890',
      cargo: 'Encargada',
      turno: 'Mañana',
      horarioProgramado: getShiftByName('Mañana').horario,
      activo: true,
    },
    {
      id: 'emp-02',
      nombreCompleto: 'Carlos Pérez',
      avatarUrl: AVATARS.carlos,
      dni: '35.123.889',
      telefono: '+54 9 11 5632-1104',
      cargo: 'Recepcionista',
      turno: 'Mañana',
      horarioProgramado: getShiftByName('Mañana').horario,
      activo: true,
    },
    {
      id: 'emp-03',
      nombreCompleto: 'Ana Torres',
      avatarUrl: AVATARS.ana,
      dni: '38.990.112',
      telefono: '+54 9 11 6120-3345',
      cargo: 'Mucama',
      turno: 'Mañana',
      horarioProgramado: getShiftByName('Mañana').horario,
      activo: true,
    },
    {
      id: 'emp-04',
      nombreCompleto: 'Lucía Díaz',
      avatarUrl: AVATARS.lucia,
      dni: '40.231.554',
      telefono: '+54 9 11 4890-7712',
      cargo: 'Mucama',
      turno: 'Mañana',
      horarioProgramado: getShiftByName('Mañana').horario,
      activo: true,
    },
    {
      id: 'emp-05',
      nombreCompleto: 'Martín Ruiz',
      avatarUrl: AVATARS.martin,
      dni: '34.567.890',
      telefono: '+54 9 11 5234-9901',
      cargo: 'Recepcionista',
      turno: 'Tarde',
      horarioProgramado: getShiftByName('Tarde').horario,
      activo: true,
    },
    {
      id: 'emp-06',
      nombreCompleto: 'Sofía Rojas',
      avatarUrl: AVATARS.sofia,
      dni: '36.789.012',
      telefono: '+54 9 11 6789-2210',
      cargo: 'Mucama',
      turno: 'Tarde',
      horarioProgramado: getShiftByName('Tarde').horario,
      activo: true,
    },
    {
      id: 'emp-07',
      nombreCompleto: 'Daniela Herrera',
      avatarUrl: AVATARS.daniela,
      dni: '39.456.123',
      telefono: '+54 9 11 5901-4432',
      cargo: 'Mucama',
      turno: 'Tarde',
      horarioProgramado: getShiftByName('Tarde').horario,
      activo: true,
    },
    {
      id: 'emp-08',
      nombreCompleto: 'Camila Sosa',
      avatarUrl: AVATARS.camila,
      dni: '41.333.444',
      telefono: '+54 9 11 6345-8821',
      cargo: 'Recepcionista',
      turno: 'Noche',
      horarioProgramado: getShiftByName('Noche').horario,
      activo: true,
    },
    {
      id: 'emp-09',
      nombreCompleto: 'Valentina Gómez',
      avatarUrl: AVATARS.valentina,
      dni: '31.987.654',
      telefono: '+54 9 11 4712-5567',
      cargo: 'Mucama',
      turno: 'Noche',
      horarioProgramado: getShiftByName('Noche').horario,
      activo: true,
    },
    {
      id: 'emp-10',
      nombreCompleto: 'Federico Luna',
      avatarUrl: AVATARS.federico,
      dni: '42.111.222',
      telefono: '+54 9 11 5823-9012',
      cargo: 'Mucama',
      turno: 'Noche',
      horarioProgramado: getShiftByName('Noche').horario,
      activo: true,
    },
  ];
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
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from('perfiles')
        .select('id, nombre_completo, rol, activo, created_at')
        .order('nombre_completo', { ascending: true });

      if (!error && data && data.length > 0) {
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
      }
    } catch {
      // Fall back to offline demo staff list
    }
  }

  return buildPersonalInfoResponse(getDemoEmpleados());
}
