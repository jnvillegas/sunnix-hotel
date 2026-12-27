'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { getConfiguracionAction } from '@/actions/configuracion';
import { checkInSchema, checkOutSchema } from '@/lib/validation/schemas';
import type { MetodoPago, EsquemaTarifa, Json } from '@/types';
import { revalidatePath } from 'next/cache';

export interface CheckInInput {
  habitacionId: string;
  esPernocte: boolean;
  duracionMinutos?: number;
  esquemaTarifa?: EsquemaTarifa;
  montoBase?: number;
  patenteVehiculo?: string;
  personasAdicionales?: number;
}

export interface CheckInResult {
  success?: boolean;
  error?: string;
  estadiaId?: string;
}

export interface CheckOutPaymentItem {
  metodo: MetodoPago;
  monto: number;
  comprobante_nro?: string;
}

export interface CheckOutInput {
  estadiaId: string;
  habitacionId: string;
  pagos: CheckOutPaymentItem[];
  montoFinalTiempo: number;
  montoConsumos: number;
  duracionFinalMinutos?: number;
  comprobanteEmitido?: boolean;
}

export interface CheckOutResult {
  success?: boolean;
  error?: string;
}

/**
 * [EST-01] Express Check-in and Dispatch.
 * Server-authoritative via atomic Postgres RPC `rpc_checkin_habitacion`.
 * Ignores any client-supplied tariff amount (`montoBase`).
 */
export async function checkInAction(input: CheckInInput): Promise<CheckInResult> {
  try {
    await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return {
      error:
        'Bloqueo Operativo [CAJA-01]: Se requiere una caja abierta para realizar un Check-in.',
    };
  }

  const parsed = checkInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de check-in inválidos.',
    };
  }

  const {
    habitacionId,
    esPernocte,
    duracionMinutos,
    esquemaTarifa,
    patenteVehiculo,
    personasAdicionales,
  } = parsed.data;

  try {
    const config = await getConfiguracionAction();
    const allowPlate =
      !config.seguridad.anonimatoHuespedEstricto &&
      config.seguridad.solicitarPatenteOpcional;
    const sanitizedPatente = allowPlate ? patenteVehiculo || null : null;

    const duracionFinal = duracionMinutos ?? (esPernocte ? 540 : config.operacion.turnoBaseMinutos);
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('rpc_checkin_habitacion', {
      p_habitacion_id: habitacionId,
      p_tipo_turno: esPernocte ? 'PERNOCTE' : 'TURNO_BASE',
      p_duracion_minutos: duracionFinal,
      p_personas_adicionales: personasAdicionales,
      p_patente_vehiculo: sanitizedPatente,
      p_observaciones: null,
      p_esquema_tarifa: esquemaTarifa ?? null,
    });

    if (error) {
      console.error('rpc_checkin_habitacion error:', error);
      return { error: 'No se pudo registrar el check-in. Verifique el estado de la habitación.' };
    }

    const resultObj =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : null;

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    return {
      success: true,
      estadiaId: resultObj?.estadia_id ? String(resultObj.estadia_id) : undefined,
    };
  } catch (err) {
    console.error('CheckInAction error:', err);
    return { error: 'Ocurrió un error al registrar el check-in.' };
  }
}

/**
 * [EST-04] / [EST-05] Check-out, Settlement, and Dispatch.
 * Server-authoritative via atomic Postgres RPC `rpc_checkout_estadia`.
 * Ignores client-supplied `montoFinalTiempo` and `montoConsumos`.
 */
export async function checkOutAction(input: CheckOutInput): Promise<CheckOutResult> {
  try {
    await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Debe tener una caja abierta para realizar el check-out.' };
  }

  const parsed = checkOutSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de check-out inválidos.',
    };
  }

  const { estadiaId, pagos, comprobanteEmitido } = parsed.data;

  try {
    const supabase = await createClient();

    const pagosPayload: Json = pagos.map((p) => ({
      metodo: p.metodo,
      monto: p.monto,
    }));

    const { error } = await supabase.rpc('rpc_checkout_estadia', {
      p_estadia_id: estadiaId,
      p_pagos: pagosPayload,
      p_observaciones: null,
      p_comprobante_emitido: comprobanteEmitido,
    });

    if (error) {
      console.error('rpc_checkout_estadia error:', error);
      if (error.message?.toLowerCase().includes('cobro incompleto')) {
        return { error: 'Cobro incompleto: el monto abonado no cubre el total de la estadía.' };
      }
      return { error: 'No se pudo completar el check-out.' };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/caja');
    return { success: true };
  } catch (err) {
    console.error('CheckOutAction error:', err);
    return { error: 'Ocurrió un error al completar el check-out.' };
  }
}
