'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  getAuthenticatedSession,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { cerrarCajaCiegaSchema } from '@/lib/validation/schemas';
import { getCurrentShift } from '@/lib/shifts/workShifts';
import { getHabitacionesRack } from './rack';
import { redirect } from 'next/navigation';
import type {
  EstadoSesionOperativa,
  CierreCajaInput,
  ResultadoCierreCaja,
  CierreCajaAuditoriaRow,
  LogAuditoriaConUsuario,
  PasePostaItem,
  Json,
} from '@/types';
import { revalidatePath } from 'next/cache';

export interface CajaActionResult {
  error?: string;
  success?: boolean;
}

export interface UltimoPasePostaResumen {
  cajaSesionId: string;
  fechaCierre: string | null;
  cajeroSaliente: string;
  habitaciones: PasePostaItem[];
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    msg.includes('column') ||
    msg.includes('schema cache')
  );
}

function parsePasePosta(raw: unknown): PasePostaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is PasePostaItem =>
      Boolean(item) &&
      typeof item === 'object' &&
      'habitacion_numero' in item &&
      'estadia_id' in item
  );
}

async function buildPasePostaSnapshot(): Promise<PasePostaItem[]> {
  const rooms = await getHabitacionesRack();
  const estadosOcupados = new Set(['OCUPADA', 'POR_VENCER', 'EN_COBRO']);

  return rooms
    .filter((r) => estadosOcupados.has(r.estado_actual) && r.estadia_activa !== null)
    .map((r) => {
      const est = r.estadia_activa!;
      const montoTiempo = Number(est.monto_tiempo) || 0;
      const montoConsumos = Number(est.monto_consumos) || 0;
      return {
        habitacion_id: r.id,
        habitacion_numero: r.numero,
        categoria: r.categoria.nombre,
        estadia_id: est.id,
        fecha_ingreso: est.fecha_ingreso,
        fecha_vencimiento_estimada: est.fecha_vencimiento_estimada,
        monto_tiempo: montoTiempo,
        monto_consumos: montoConsumos,
        saldo_pendiente: montoTiempo + montoConsumos,
        patente_vehiculo: est.patente_vehiculo,
      };
    });
}

/**
 * Returns currently occupied rooms for Shift Handover (Pase de Posta) preview.
 */
export async function getHabitacionesOcupadasPasePostaAction(): Promise<PasePostaItem[]> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });
  return buildPasePostaSnapshot();
}

/**
 * Returns the Shift Handover (Pase de Posta) from the last closed cash session
 * via SECURITY DEFINER RPC `rpc_get_ultimo_pase_posta` (no sensitive cash totals exposed).
 */
export async function getUltimoPasePostaAction(): Promise<UltimoPasePostaResumen | null> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('rpc_get_ultimo_pase_posta');

    if (error || !Array.isArray(data) || data.length === 0) {
      return null;
    }

    const row = data[0];
    const habitaciones = parsePasePosta(row.pase_posta);
    if (habitaciones.length === 0) {
      return null;
    }

    return {
      cajaSesionId: row.caja_sesion_id,
      fechaCierre: row.fecha_cierre,
      cajeroSaliente: row.cajero_nombre || 'Turno anterior',
      habitaciones,
    };
  } catch (err) {
    console.error('Error loading latest shift handover:', err);
    return null;
  }
}

/**
 * Returns the authenticated operator session state.
 */
export async function getEstadoSesionOperativa(): Promise<EstadoSesionOperativa | null> {
  return getAuthenticatedSession();
}

/**
 * Opens a new cash register shift session ([CAJA-01]).
 */
export async function abrirCajaAction(formData: FormData): Promise<CajaActionResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'No autenticado. Por favor inicie sesión.' };
  }

  const montoInicialRaw = formData.get('monto_inicial');
  const observaciones = String(formData.get('observaciones') ?? '').trim().slice(0, 500) || null;
  const monto_inicial = Number(montoInicialRaw);

  if (!Number.isFinite(monto_inicial) || monto_inicial < 0 || monto_inicial > 100_000_000) {
    return { error: 'El monto inicial debe ser un número mayor o igual a 0.' };
  }

  const userId = sesion.usuario.id;
  const turnoActual = getCurrentShift().id;
  const fechaAperturaIso = new Date().toISOString();

  let alreadyOpen = false;

  try {
    const supabase = await createClient();

    const { data: cajaExistente, error: existingErr } = await supabase
      .from('cajas_sesion')
      .select('id')
      .eq('usuario_id', userId)
      .eq('estado', 'ABIERTA')
      .maybeSingle();

    if (existingErr) {
      console.error('Error checking open cash session:', existingErr);
      return { error: 'No se pudo verificar el estado de la caja.' };
    }

    if (cajaExistente) {
      alreadyOpen = true;
    } else {
      const baseInsert = {
        usuario_id: userId,
        monto_inicial,
        estado: 'ABIERTA' as const,
        fecha_apertura: fechaAperturaIso,
        observaciones,
      };

      let { error: insertErr } = await supabase.from('cajas_sesion').insert({
        ...baseInsert,
        turno: turnoActual,
      });

      if (insertErr && isMissingColumnError(insertErr)) {
        const retry = await supabase.from('cajas_sesion').insert(baseInsert);
        insertErr = retry.error;
      }

      if (insertErr) {
        console.error('Error opening cash session:', insertErr);
        return { error: 'No se pudo registrar la apertura de caja.' };
      }
    }
  } catch (err) {
    console.error('Unexpected error opening cash session:', err);
    return { error: 'Ocurrió un error al abrir la caja.' };
  }

  if (alreadyOpen) {
    redirect('/dashboard');
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/caja');
  redirect('/dashboard');
}

/**
 * [CAJA-03] / [CAJA-04] / [CAJA-05] Blind cash close via atomic Postgres RPC `rpc_cerrar_caja_ciega`.
 * Never exposes `montoSistemaEfectivo` or `diferenciaEfectivo` to non-ADMIN roles.
 */
export async function cerrarCajaCiegaAction(input: CierreCajaInput): Promise<ResultadoCierreCaja> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado.' };
  }

  const parsed = cerrarCajaCiegaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de cierre de caja inválidos.',
    };
  }

  const { cajaSesionId, billetes, observaciones } = parsed.data;

  if (sesion.caja_activa?.id !== cajaSesionId) {
    return { error: 'Identificador de sesión de caja no válido para el operador actual.' };
  }

  try {
    const supabase = await createClient();
    const pasePosta = await buildPasePostaSnapshot();

    const { data, error } = await supabase.rpc('rpc_cerrar_caja_ciega', {
      p_caja_sesion_id: cajaSesionId,
      p_billetes: billetes as unknown as Json,
      p_observaciones: observaciones ?? null,
      p_pase_posta: JSON.parse(JSON.stringify(pasePosta)) as Json,
    });

    if (error) {
      console.error('rpc_cerrar_caja_ciega error:', error);
      return { error: 'No se pudo completar el cierre de caja.' };
    }

    const resultObj =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : null;

    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore transport errors after session is sealed
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard/auditoria');
    revalidatePath('/caja/cierre');
    revalidatePath('/caja/apertura');

    const baseResponse: ResultadoCierreCaja = {
      success: true,
      cajaSesionId,
      montoDeclaradoEfectivo: Number(resultObj?.monto_declarado_efectivo) || 0,
    };

    // Blind cash close enforcement: only ADMIN receives system totals and variance
    if (sesion.usuario.rol === 'ADMIN' && resultObj) {
      baseResponse.montoSistemaEfectivo = Number(resultObj.total_sistema_efectivo) || 0;
      baseResponse.diferenciaEfectivo = Number(resultObj.diferencia_efectivo) || 0;
    }

    return baseResponse;
  } catch (err) {
    console.error('Error closing blind cash session:', err);
    return { error: 'No se pudo completar el cierre de caja.' };
  }
}

/**
 * Queries cash session history for the Executive Audit module (ADMIN only)
 * via SECURITY DEFINER RPC `rpc_get_historial_cajas`.
 */
export async function getHistorialCajasAction(): Promise<CierreCajaAuditoriaRow[]> {
  await requireOperatorSession({ allowedRoles: ['ADMIN'] });

  const supabase = await createClient();

  try {
    const { data, error } = await supabase.rpc('rpc_get_historial_cajas', {
      p_limit: 50,
    });

    if (error || !Array.isArray(data) || data.length === 0) {
      return [];
    }

    return data.map((item) => ({
      id: item.id,
      usuario_id: item.usuario_id,
      cajero_nombre: item.cajero_nombre || 'Operador',
      monto_inicial: Number(item.monto_inicial) || 0,
      monto_declarado_efectivo: item.monto_declarado_efectivo,
      total_sistema_efectivo: item.total_sistema_efectivo,
      diferencia_efectivo: item.diferencia_efectivo,
      estado: item.estado,
      fecha_apertura: item.fecha_apertura,
      fecha_cierre: item.fecha_cierre,
      observaciones: item.observaciones,
      pase_posta: parsePasePosta(item.pase_posta),
    }));
  } catch (err) {
    console.error('Error loading cash history:', err);
    return [];
  }
}

/**
 * Queries audit logs for the Executive Audit module (ADMIN only).
 */
export async function getLogsAuditoriaAction(): Promise<LogAuditoriaConUsuario[]> {
  await requireOperatorSession({ allowedRoles: ['ADMIN'] });

  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from('logs_auditoria')
      .select('id, usuario_id, accion, tabla_afectada, registro_id, detalles, created_at, perfiles(nombre_completo)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) {
      return [];
    }

    return data.map((row) => {
      const perfil = Array.isArray(row.perfiles) ? row.perfiles[0] : row.perfiles;
      return {
        id: row.id,
        usuario_id: row.usuario_id,
        accion: row.accion,
        tabla_afectada: row.tabla_afectada,
        registro_id: row.registro_id,
        detalles: row.detalles,
        created_at: row.created_at,
        usuario_nombre: perfil?.nombre_completo ?? null,
      };
    });
  } catch (err) {
    console.error('Error loading audit logs:', err);
    return [];
  }
}
