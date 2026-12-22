'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getEstadoSesionOperativa } from './caja';
import { DEFAULT_MATRIZ_TARIFAS } from '@/lib/tariffs/hotelMatrix';
import type { HotelConfiguracionData, Json } from '@/types';
import { revalidatePath } from 'next/cache';

const CONFIG_KEY = 'operacion_hotel';

const defaultConfiguration: HotelConfiguracionData = {
  general: {
    nombreHotel: 'Sunnix Hotel & Suites',
    razonSocial: 'Sunnix Alojamiento S.R.L.',
    direccion: 'Av. del Libertador 4820, Buenos Aires',
    telefono: '+54 11 4892-0099',
    email: 'administracion@sunnixhotel.com',
    cuit: '30-71829304-8',
    moneda: 'ARS ($)',
    capacidadSuites: 15,
  },
  operacion: {
    toleranciaGraciaMinutos: 15,
    alertaVencimientoMinutos: 15,
    turnoBaseMinutos: 90,
    turnoExtendidoMinutos: 180,
    bloqueExtraMinutos: 30,
    horarioInicioPernocte: '22:00',
    horarioFinPernocte: '12:00',
    maxPersonasSinRecargo: 2,
    recargoPersonaAdicional: 4000,
  },
  tarifas: [
    { id: 'cat-estandar', categoria: 'Estándar', turno2h: 11000, turno3h: 18000, pernocte: 42000, horaExtra: 5000 },
    { id: 'cat-tematica', categoria: 'Temática', turno2h: 12000, turno3h: 20000, pernocte: 45000, horaExtra: 5500 },
    { id: 'cat-superior', categoria: 'Superior', turno2h: 13500, turno3h: 22000, pernocte: 50000, horaExtra: 6000 },
    { id: 'cat-zen', categoria: 'Zen', turno2h: 16000, turno3h: 24000, pernocte: 50000, horaExtra: 6500 },
    { id: 'cat-premium', categoria: 'Premium', turno2h: 17500, turno3h: 26000, pernocte: 55000, horaExtra: 7500 },
  ],
  esFeriadoHoy: false,
  matrizTarifas: DEFAULT_MATRIZ_TARIFAS,
  seguridad: {
    modoArqueoCiego: true,
    bloqueoSesionSinCaja: true,
    margenToleranciaDesvio: 2000,
    anonimatoHuespedEstricto: true,
    solicitarPatenteOpcional: true,
    auditoriaModificacionesObligatoria: true,
  },
  domotica: {
    habilitado: true,
    ipControlador: '192.168.1.150',
    puertoMqtt: 1883,
    corteAutomaticoLimpieza: true,
    delayCorteMinutos: 5,
    autoEnergizacionCheckIn: true,
  },
};

let memoryConfiguration: HotelConfiguracionData = structuredClone(defaultConfiguration);

function mergeConfigWithDefaults(
  raw: Partial<HotelConfiguracionData> | null | undefined
): HotelConfiguracionData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(defaultConfiguration);
  }

  return {
    general: { ...defaultConfiguration.general, ...(raw.general || {}) },
    operacion: { ...defaultConfiguration.operacion, ...(raw.operacion || {}) },
    tarifas: Array.isArray(raw.tarifas) && raw.tarifas.length > 0 ? raw.tarifas : defaultConfiguration.tarifas,
    esFeriadoHoy: typeof raw.esFeriadoHoy === 'boolean' ? raw.esFeriadoHoy : defaultConfiguration.esFeriadoHoy,
    matrizTarifas:
      Array.isArray(raw.matrizTarifas) && raw.matrizTarifas.length > 0
        ? raw.matrizTarifas
        : DEFAULT_MATRIZ_TARIFAS,
    seguridad: { ...defaultConfiguration.seguridad, ...(raw.seguridad || {}) },
    domotica: { ...defaultConfiguration.domotica, ...(raw.domotica || {}) },
  };
}

export async function getConfiguracionAction(): Promise<HotelConfiguracionData> {
  if (!isSupabaseConfigured()) {
    return structuredClone(memoryConfiguration);
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('configuracion_hotel')
      .select('valor')
      .eq('clave', CONFIG_KEY)
      .maybeSingle();

    if (error || !data || !data.valor) {
      return structuredClone(memoryConfiguration);
    }

    const merged = mergeConfigWithDefaults(
      data.valor as unknown as Partial<HotelConfiguracionData>
    );
    memoryConfiguration = structuredClone(merged);
    return merged;
  } catch {
    return structuredClone(memoryConfiguration);
  }
}

export async function saveConfiguracionAction(
  nuevaConfig: Partial<HotelConfiguracionData>
): Promise<{ success: boolean; message?: string; error?: string; data?: HotelConfiguracionData }> {
  const sesion = await getEstadoSesionOperativa();
  if (!sesion || sesion.usuario.rol !== 'ADMIN') {
    return {
      success: false,
      error: 'Acceso denegado: solo el rol ADMIN puede modificar la configuración y las tarifas.',
    };
  }

  const current = await getConfiguracionAction();
  const merged = mergeConfigWithDefaults({
    ...current,
    ...nuevaConfig,
    general: { ...current.general, ...(nuevaConfig.general || {}) },
    operacion: { ...current.operacion, ...(nuevaConfig.operacion || {}) },
    seguridad: { ...current.seguridad, ...(nuevaConfig.seguridad || {}) },
    domotica: { ...current.domotica, ...(nuevaConfig.domotica || {}) },
    matrizTarifas: nuevaConfig.matrizTarifas ?? current.matrizTarifas,
    esFeriadoHoy:
      typeof nuevaConfig.esFeriadoHoy === 'boolean'
        ? nuevaConfig.esFeriadoHoy
        : current.esFeriadoHoy,
  });

  memoryConfiguration = structuredClone(merged);

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { error: upsertError } = await supabase
        .from('configuracion_hotel')
        .upsert(
          {
            clave: CONFIG_KEY,
            valor: JSON.parse(JSON.stringify(merged)) as Json,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'clave' }
        );

      if (upsertError) {
        console.warn('configuracion_hotel upsert fallback (tabla pendiente de migración):', upsertError.message);
      }

      await supabase.from('logs_auditoria').insert({
        usuario_id: sesion.usuario.id,
        accion: 'ACTUALIZACION_CONFIGURACION_SISTEMA',
        tabla_afectada: 'configuracion_hotel',
        registro_id: null,
        detalles: JSON.parse(
          JSON.stringify({
            clave: CONFIG_KEY,
            esFeriadoHoy: merged.esFeriadoHoy,
            operador: sesion.usuario.nombre_completo,
            timestamp: new Date().toISOString(),
          })
        ) as Json,
      });
    } catch (error) {
      console.warn('Error no bloqueante al persistir configuracion_hotel:', error);
    }
  }

  revalidatePath('/dashboard/configuracion');
  revalidatePath('/dashboard/habitaciones');
  revalidatePath('/dashboard');

  return {
    success: true,
    message: 'Configuración actualizada correctamente.',
    data: merged,
  };
}

export async function toggleFeriadoAction(
  esFeriadoHoy: boolean
): Promise<{ success: boolean; esFeriadoHoy?: boolean; error?: string }> {
  const sesion = await getEstadoSesionOperativa();
  if (!sesion || sesion.usuario.rol !== 'ADMIN') {
    return {
      success: false,
      error: 'Acceso denegado: solo el rol ADMIN puede activar o desactivar el Modo Feriado.',
    };
  }

  const res = await saveConfiguracionAction({ esFeriadoHoy });
  if (!res.success) {
    return { success: false, error: res.error };
  }

  return { success: true, esFeriadoHoy };
}
