'use server';

import { randomBytes, randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import {
  INTERNAL_STAFF_EMAIL_DOMAIN,
  normalizeUsername,
  usernameToAuthEmail,
} from '@/lib/auth/username';
import {
  crearPersonalSchema,
  editarPersonalSchema,
  resetPasswordPersonalSchema,
  toggleActivoPersonalSchema,
} from '@/lib/validation/schemas';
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
  TurnoLaboral,
} from '@/types';

const PERMANENT_BAN_DURATION = '876000h';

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

export type PersonalActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

export interface CrearPersonalInput {
  nombre_completo: string;
  rol: RolUsuario;
  turno: TurnoLaboral;
  dni?: string;
  telefono?: string;
  tiene_acceso?: boolean;
  username?: string;
  password?: string;
}

export interface EditarPersonalInput {
  id: string;
  nombre_completo: string;
  rol: RolUsuario;
  turno: TurnoLaboral;
  dni?: string;
  telefono?: string;
  habilitar_acceso?: boolean;
  username?: string;
  password?: string;
}

export interface ResetPasswordPersonalInput {
  id: string;
  password: string;
}

export interface ToggleActivoPersonalInput {
  id: string;
  activo: boolean;
}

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

function normalizeTurno(value: string | null | undefined): TurnoLaboral {
  if (value === 'Mañana' || value === 'Tarde' || value === 'Noche') {
    return value;
  }
  return 'Mañana';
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

function generateLockedStaffPassword(): string {
  return `Lk!${randomBytes(24).toString('base64url')}9a`;
}

function getActionErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof AuthorizationError) {
    return err.message;
  }
  if (err instanceof Error && err.message.includes('SUPABASE_SERVICE_ROLE_KEY')) {
    return 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor para administrar cuentas de personal.';
  }
  return fallback;
}

export async function getInformacionPersonalAction(): Promise<PersonalInfoData> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR'],
  });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('perfiles')
      .select('id, nombre_completo, rol, activo, username, dni, telefono, turno, created_at')
      .order('nombre_completo', { ascending: true });

    if (error || !data) {
      return buildPersonalInfoResponse([]);
    }

    const empleados: PersonalInfoItem[] = data.map((row, idx) => {
      const turno = normalizeTurno(row.turno);
      const shift = getShiftByName(turno);
      const username = row.username ?? null;
      const tieneAcceso = username !== null || row.rol !== 'MUCAMA';

      return {
        id: row.id,
        nombreCompleto: row.nombre_completo,
        avatarUrl: AVATAR_POOL[idx % AVATAR_POOL.length],
        username,
        dni: row.dni?.trim() || '—',
        telefono: row.telefono?.trim() || '—',
        cargo: mapRolUsuarioToCargo(row.rol),
        rol: row.rol,
        turno: shift.nombre,
        horarioProgramado: shift.horario,
        activo: row.activo !== false,
        tieneAcceso,
      };
    });

    return buildPersonalInfoResponse(empleados);
  } catch (err) {
    console.error('Error loading staff information:', err);
    return buildPersonalInfoResponse([]);
  }
}

export async function crearPersonalAction(
  input: CrearPersonalInput
): Promise<PersonalActionResult<{ id: string }>> {
  try {
    const session = await requireOperatorSession({
      allowedRoles: ['ADMIN'],
    });

    const parsed = crearPersonalSchema.safeParse({
      ...input,
      tiene_acceso: input.tiene_acceso ?? input.rol !== 'MUCAMA',
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Verifique los datos ingresados.',
      };
    }

    const {
      nombre_completo,
      rol,
      turno,
      dni,
      telefono,
      tiene_acceso,
      username,
      password,
    } = parsed.data;

    const hasAccess = rol !== 'MUCAMA' || tiene_acceso;
    const normalizedUsername = hasAccess ? normalizeUsername(username ?? '') : null;

    const adminClient = createAdminClient();

    if (normalizedUsername) {
      const { data: existingUser, error: lookupError } = await adminClient
        .from('perfiles')
        .select('id')
        .eq('username', normalizedUsername)
        .maybeSingle();

      if (lookupError) {
        console.error('Error checking username uniqueness:', lookupError);
        return {
          ok: false,
          error: 'No se pudo verificar la disponibilidad del nombre de usuario.',
        };
      }

      if (existingUser) {
        return {
          ok: false,
          error: 'Ya existe un integrante del personal con ese nombre de usuario.',
        };
      }
    }

    const authEmail = normalizedUsername
      ? usernameToAuthEmail(normalizedUsername)
      : `mucama.${randomUUID()}@${INTERNAL_STAFF_EMAIL_DOMAIN}`;
    const authPassword = hasAccess ? (password ?? '') : generateLockedStaffPassword();

    const { data: createdAuth, error: createError } =
      await adminClient.auth.admin.createUser({
        email: authEmail,
        password: authPassword,
        email_confirm: true,
        ...(hasAccess ? {} : { ban_duration: PERMANENT_BAN_DURATION }),
        user_metadata: {
          nombre_completo,
        },
      });

    if (createError || !createdAuth.user) {
      console.error('Error creating auth user for staff:', createError);
      const isDuplicate = createError?.message?.toLowerCase().includes('already');
      return {
        ok: false,
        error: isDuplicate
          ? 'Ese nombre de usuario ya se encuentra registrado.'
          : 'No se pudo crear la cuenta del personal. Intente nuevamente.',
      };
    }

    const newUserId = createdAuth.user.id;

    // Upsert guarantees the profile row is written even if the trigger was delayed or skipped,
    // and .single() ensures a 0-row write cannot silently bypass auth user rollback.
    const { data: savedPerfil, error: upsertPerfilError } = await adminClient
      .from('perfiles')
      .upsert(
        {
          id: newUserId,
          nombre_completo,
          rol,
          username: normalizedUsername,
          dni: dni?.trim() || null,
          telefono: telefono?.trim() || null,
          turno,
          activo: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('id')
      .single();

    if (upsertPerfilError || !savedPerfil) {
      console.error('Error upserting staff profile after auth creation:', upsertPerfilError);
      const { error: rollbackError } = await adminClient.auth.admin.deleteUser(newUserId);
      if (rollbackError) {
        console.error('Failed to rollback auth user after profile error:', rollbackError);
      }
      return {
        ok: false,
        error: 'No se pudo guardar la ficha del personal. Se revirtió la operación.',
      };
    }

    const supabase = await createClient();
    const { error: auditError } = await supabase.from('logs_auditoria').insert({
      usuario_id: session.usuario.id,
      accion: 'CREAR_PERSONAL',
      tabla_afectada: 'perfiles',
      registro_id: newUserId,
      detalles: {
        nombre_completo,
        rol,
        turno,
        username: normalizedUsername,
        tiene_acceso: hasAccess,
      },
    });

    if (auditError) {
      console.error('Error recording CREAR_PERSONAL audit log:', auditError);
    }

    revalidatePath('/dashboard/personal');
    revalidatePath('/dashboard/limpieza');

    return { ok: true, data: { id: newUserId } };
  } catch (err) {
    console.error('Unexpected error creating staff:', err);
    return {
      ok: false,
      error: getActionErrorMessage(err, 'Ocurrió un error al crear el personal.'),
    };
  }
}

export async function editarPersonalAction(
  input: EditarPersonalInput
): Promise<PersonalActionResult> {
  try {
    const session = await requireOperatorSession({
      allowedRoles: ['ADMIN'],
    });

    const parsed = editarPersonalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Verifique los datos ingresados.',
      };
    }

    const {
      id,
      nombre_completo,
      rol,
      turno,
      dni,
      telefono,
      habilitar_acceso,
      username,
      password,
    } = parsed.data;

    if (id === session.usuario.id && rol !== 'ADMIN') {
      return {
        ok: false,
        error: 'No puede quitarse a sí mismo el rol de Administrador.',
      };
    }

    const adminClient = createAdminClient();

    const { data: target, error: targetError } = await adminClient
      .from('perfiles')
      .select('id, nombre_completo, rol, activo, username, turno')
      .eq('id', id)
      .maybeSingle();

    if (targetError || !target) {
      return {
        ok: false,
        error: 'No se encontró el integrante del personal seleccionado.',
      };
    }

    const currentlyHasAccess = target.username !== null || target.rol !== 'MUCAMA';

    if (!currentlyHasAccess && rol !== 'MUCAMA' && !habilitar_acceso) {
      return {
        ok: false,
        error:
          'Para asignar este rol debe habilitar el acceso al sistema indicando un usuario y contraseña.',
      };
    }

    let assignedUsername: string | undefined;

    if (habilitar_acceso && !currentlyHasAccess) {
      const normalizedUsername = normalizeUsername(username ?? '');

      const { data: existingUser, error: lookupError } = await adminClient
        .from('perfiles')
        .select('id')
        .eq('username', normalizedUsername)
        .neq('id', id)
        .maybeSingle();

      if (lookupError) {
        console.error('Error checking username uniqueness on edit:', lookupError);
        return {
          ok: false,
          error: 'No se pudo verificar la disponibilidad del nombre de usuario.',
        };
      }

      if (existingUser) {
        return {
          ok: false,
          error: 'Ya existe otro integrante del personal con ese nombre de usuario.',
        };
      }

      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(
        id,
        {
          email: usernameToAuthEmail(normalizedUsername),
          password: password ?? '',
          email_confirm: true,
          ban_duration: target.activo ? 'none' : PERMANENT_BAN_DURATION,
          user_metadata: {
            nombre_completo,
          },
        }
      );

      if (authUpdateError) {
        console.error('Error enabling auth access for staff:', authUpdateError);
        const isDuplicate = authUpdateError.message?.toLowerCase().includes('already');
        return {
          ok: false,
          error: isDuplicate
            ? 'Ese nombre de usuario ya se encuentra registrado.'
            : 'No se pudo habilitar el acceso en el sistema de autenticación.',
        };
      }

      assignedUsername = normalizedUsername;
    }

    const { error: updateError } = await adminClient
      .from('perfiles')
      .update({
        nombre_completo,
        rol,
        turno,
        dni: dni?.trim() || null,
        telefono: telefono?.trim() || null,
        ...(assignedUsername !== undefined ? { username: assignedUsername } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      console.error('Error updating staff profile:', updateError);
      if (assignedUsername !== undefined) {
        const { error: rollbackError } = await adminClient.auth.admin.updateUserById(id, {
          ban_duration: PERMANENT_BAN_DURATION,
        });
        if (rollbackError) {
          console.error(
            'Failed to rollback auth ban_duration after profile update error:',
            rollbackError
          );
        }
      }
      return {
        ok: false,
        error: 'No se pudieron guardar los cambios del personal.',
      };
    }

    const supabase = await createClient();
    const { error: auditError } = await supabase.from('logs_auditoria').insert({
      usuario_id: session.usuario.id,
      accion: 'EDITAR_PERSONAL',
      tabla_afectada: 'perfiles',
      registro_id: id,
      detalles: {
        nombre_completo,
        rol,
        turno,
        acceso_habilitado: assignedUsername !== undefined,
        username: assignedUsername ?? target.username,
      },
    });

    if (auditError) {
      console.error('Error recording EDITAR_PERSONAL audit log:', auditError);
    }

    revalidatePath('/dashboard/personal');
    revalidatePath('/dashboard/limpieza');

    return { ok: true };
  } catch (err) {
    console.error('Unexpected error editing staff:', err);
    return {
      ok: false,
      error: getActionErrorMessage(err, 'Ocurrió un error al editar el personal.'),
    };
  }
}

export async function resetPasswordPersonalAction(
  input: ResetPasswordPersonalInput
): Promise<PersonalActionResult> {
  try {
    const session = await requireOperatorSession({
      allowedRoles: ['ADMIN'],
    });

    const parsed = resetPasswordPersonalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Verifique la contraseña ingresada.',
      };
    }

    const adminClient = createAdminClient();

    const { data: target, error: targetError } = await adminClient
      .from('perfiles')
      .select('id, nombre_completo, rol, username')
      .eq('id', parsed.data.id)
      .maybeSingle();

    if (targetError || !target) {
      return {
        ok: false,
        error: 'No se encontró el integrante del personal seleccionado.',
      };
    }

    if (target.rol === 'MUCAMA' && target.username === null) {
      return {
        ok: false,
        error: 'Esta persona no tiene acceso al sistema habilitado.',
      };
    }

    const { error: authError } = await adminClient.auth.admin.updateUserById(
      parsed.data.id,
      {
        password: parsed.data.password,
      }
    );

    if (authError) {
      console.error('Error resetting staff password:', authError);
      return {
        ok: false,
        error: 'No se pudo actualizar la contraseña. Intente nuevamente.',
      };
    }

    const supabase = await createClient();
    const { error: auditError } = await supabase.from('logs_auditoria').insert({
      usuario_id: session.usuario.id,
      accion: 'RESET_PASSWORD_PERSONAL',
      tabla_afectada: 'perfiles',
      registro_id: parsed.data.id,
      detalles: {
        nombre_completo: target.nombre_completo,
        username: target.username,
      },
    });

    if (auditError) {
      console.error('Error recording RESET_PASSWORD_PERSONAL audit log:', auditError);
    }

    revalidatePath('/dashboard/personal');

    return { ok: true };
  } catch (err) {
    console.error('Unexpected error resetting staff password:', err);
    return {
      ok: false,
      error: getActionErrorMessage(err, 'Ocurrió un error al restablecer la contraseña.'),
    };
  }
}

export async function toggleActivoPersonalAction(
  input: ToggleActivoPersonalInput
): Promise<PersonalActionResult> {
  try {
    const session = await requireOperatorSession({
      allowedRoles: ['ADMIN'],
    });

    const parsed = toggleActivoPersonalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Solicitud inválida.',
      };
    }

    const { id, activo } = parsed.data;

    if (id === session.usuario.id && !activo) {
      return {
        ok: false,
        error: 'No puede desactivar su propia cuenta de administrador.',
      };
    }

    const adminClient = createAdminClient();

    const { data: target, error: targetError } = await adminClient
      .from('perfiles')
      .select('id, nombre_completo, rol, username, activo')
      .eq('id', id)
      .maybeSingle();

    if (targetError || !target) {
      return {
        ok: false,
        error: 'No se encontró el integrante del personal seleccionado.',
      };
    }

    const hasSystemAccess = target.username !== null || target.rol !== 'MUCAMA';
    const previousBanDuration =
      target.activo && hasSystemAccess ? 'none' : PERMANENT_BAN_DURATION;
    const nextBanDuration =
      activo && hasSystemAccess ? 'none' : PERMANENT_BAN_DURATION;

    const { error: authError } = await adminClient.auth.admin.updateUserById(id, {
      ban_duration: nextBanDuration,
    });

    if (authError) {
      console.error('Error syncing auth ban status for staff:', authError);
      return {
        ok: false,
        error: 'No se pudo actualizar el estado de acceso en autenticación.',
      };
    }

    const { error: updateError } = await adminClient
      .from('perfiles')
      .update({
        activo,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      console.error('Error toggling staff active state:', updateError);
      const { error: rollbackError } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: previousBanDuration,
      });
      if (rollbackError) {
        console.error(
          'Failed to rollback auth ban_duration after toggleActivo profile error:',
          rollbackError
        );
      }
      return {
        ok: false,
        error: 'No se pudo actualizar el estado del personal.',
      };
    }

    const supabase = await createClient();
    const { error: auditError } = await supabase.from('logs_auditoria').insert({
      usuario_id: session.usuario.id,
      accion: activo ? 'ACTIVAR_PERSONAL' : 'DESACTIVAR_PERSONAL',
      tabla_afectada: 'perfiles',
      registro_id: id,
      detalles: {
        nombre_completo: target.nombre_completo,
        rol: target.rol,
        username: target.username,
        activo,
      },
    });

    if (auditError) {
      console.error('Error recording toggle active audit log:', auditError);
    }

    revalidatePath('/dashboard/personal');
    revalidatePath('/dashboard/limpieza');

    return { ok: true };
  } catch (err) {
    console.error('Unexpected error toggling staff active state:', err);
    return {
      ok: false,
      error: getActionErrorMessage(
        err,
        'Ocurrió un error al cambiar el estado del personal.'
      ),
    };
  }
}
