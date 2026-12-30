import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type {
  CajaSesion,
  EstadoSesionOperativa,
  Perfil,
  RolUsuario,
} from '@/types';

export class AuthorizationError extends Error {
  public readonly statusCode: 401 | 403;

  constructor(message: string, statusCode: 401 | 403 = 403) {
    super(message);
    this.name = 'AuthorizationError';
    this.statusCode = statusCode;
  }
}

export interface RequireOperatorSessionOptions {
  allowedRoles?: RolUsuario[];
  requireOpenCaja?: boolean;
}

const ROLE_LABELS: Record<RolUsuario, string> = {
  ADMIN: 'Administrador',
  SUPERVISOR: 'Supervisor',
  RECEPCIONISTA: 'Recepcionista',
  MUCAMA: 'Mucama',
};

export function getRoleLabel(rol: RolUsuario): string {
  return ROLE_LABELS[rol];
}

export function getHomeRouteForRole(rol: RolUsuario): string {
  return rol === 'MUCAMA' ? '/dashboard/limpieza' : '/dashboard';
}

/**
 * Resolves the authenticated Supabase user, their active profile in public.perfiles,
 * and their currently open cash register session.
 * Fails closed: returns null if unauthenticated, missing profile, or inactive profile.
 */
export const getAuthenticatedSession = cache(
  async (): Promise<EstadoSesionOperativa | null> => {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const [{ data: perfilData, error: perfilError }, { data: cajaData }] =
      await Promise.all([
        supabase
          .from('perfiles')
          .select('id, nombre_completo, rol, activo, username, dni, telefono, turno, created_at, updated_at')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('cajas_sesion')
          .select(
            'id, usuario_id, fecha_apertura, fecha_cierre, monto_inicial, monto_declarado_efectivo, estado, observaciones, pase_posta, turno'
          )
          .eq('usuario_id', user.id)
          .eq('estado', 'ABIERTA')
          .order('fecha_apertura', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    const perfil = perfilData as Perfil | null;

    // Fail closed: never invent or elevate a role when profile is missing or inactive
    if (perfilError || !perfil || !perfil.activo) {
      return null;
    }

    const cajaActiva: CajaSesion | null = cajaData
      ? {
          id: cajaData.id,
          usuario_id: cajaData.usuario_id,
          fecha_apertura: cajaData.fecha_apertura,
          fecha_cierre: cajaData.fecha_cierre,
          monto_inicial: cajaData.monto_inicial,
          monto_declarado_efectivo: cajaData.monto_declarado_efectivo,
          total_sistema_efectivo: null,
          diferencia_efectivo: null,
          saldo_proximo_turno: 0,
          total_vouchers_tarjetas: 0,
          estado: cajaData.estado,
          observaciones: cajaData.observaciones,
          pase_posta: cajaData.pase_posta,
          turno: cajaData.turno,
        }
      : null;
    const bloqueado_por_caja =
      perfil.rol === 'RECEPCIONISTA' &&
      (!cajaActiva || cajaActiva.estado !== 'ABIERTA');

    return {
      usuario: perfil,
      usuario_email: user.email ?? null,
      caja_activa: cajaActiva,
      bloqueado_por_caja,
    };
  }
);

/**
 * Enforces authentication, role-based access control, and optional open cash session
 * for Server Actions and protected server operations.
 */
export async function requireOperatorSession(
  options?: RequireOperatorSessionOptions
): Promise<EstadoSesionOperativa> {
  const session = await getAuthenticatedSession();

  if (!session) {
    throw new AuthorizationError('No autenticado. Debe iniciar sesión.', 401);
  }

  if (
    options?.allowedRoles &&
    !options.allowedRoles.includes(session.usuario.rol)
  ) {
    throw new AuthorizationError('Acceso denegado para su rol.', 403);
  }

  if (
    options?.requireOpenCaja &&
    (!session.caja_activa || session.caja_activa.estado !== 'ABIERTA')
  ) {
    throw new AuthorizationError(
      'Debe tener una caja abierta para realizar esta operación.',
      403
    );
  }

  return session;
}
