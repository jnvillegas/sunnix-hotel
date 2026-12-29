'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { configuracionPatchSchema } from '@/lib/validation/schemas';
import {
  DEFAULT_MATRIZ_TARIFAS,
  DEFAULT_MATRIZ_SWINGER,
  isSwingerCategory,
} from '@/lib/tariffs/hotelMatrix';
import type { EstadoSesionOperativa, HotelConfiguracionData, Json } from '@/types';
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
    capacidadSuites: 26,
  },
  operacion: {
    habilitarToleranciaGracia: true,
    toleranciaGraciaMinutos: 15,
    habilitarAlertaVencimiento: true,
    alertaVencimientoMinutos: 15,
    turnoBaseMinutos: 90,
    turnoExtendidoMinutos: 180,
    habilitarBloqueExtra: true,
    bloqueExtraMinutos: 30,
    habilitarInicioPernocte: true,
    horarioInicioPernocte: '22:00',
    habilitarFinPernocte: true,
    horarioFinPernocte: '12:00',
    maxPersonasSinRecargo: 2,
    recargoPersonaAdicional: 4000,
  },
  tarifas: [
    { id: 'cat-estandar', categoria: 'Estándar', turno2h: 13500, turno3h: 21500, pernocte: 42075, horaExtra: 5000 },
    { id: 'cat-tematica', categoria: 'Temática', turno2h: 14500, turno3h: 23000, pernocte: 44625, horaExtra: 5500 },
    { id: 'cat-superior', categoria: 'Superior', turno2h: 16500, turno3h: 26000, pernocte: 51000, horaExtra: 6000 },
    { id: 'cat-zen', categoria: 'Zen', turno2h: 19000, turno3h: 28000, pernocte: 56100, horaExtra: 6500 },
    { id: 'cat-premium', categoria: 'Premium', turno2h: 20500, turno3h: 30000, pernocte: 62475, horaExtra: 7500 },
    { id: 'cat-swinger', categoria: 'Swinger', turno2h: 33000, turno3h: 42000, pernocte: 42000, horaExtra: 9000 },
  ],
  esFeriadoHoy: false,
  matrizTarifas: DEFAULT_MATRIZ_TARIFAS,
  matrizSwinger: DEFAULT_MATRIZ_SWINGER,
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

function mergeConfigWithDefaults(
  raw: Partial<HotelConfiguracionData> | null | undefined
): HotelConfiguracionData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(defaultConfiguration);
  }

  const matrizTarifas =
    Array.isArray(raw.matrizTarifas) && raw.matrizTarifas.length > 0
      ? raw.matrizTarifas.filter((c) => !isSwingerCategory(c.categoria))
      : structuredClone(DEFAULT_MATRIZ_TARIFAS);

  for (const defaultCat of DEFAULT_MATRIZ_TARIFAS) {
    const exists = matrizTarifas.some(
      (c) =>
        c.id === defaultCat.id ||
        c.categoria.toLowerCase() === defaultCat.categoria.toLowerCase()
    );
    if (!exists) {
      matrizTarifas.push(structuredClone(defaultCat));
    }
  }

  const matrizSwinger =
    Array.isArray(raw.matrizSwinger) && raw.matrizSwinger.length > 0
      ? [...raw.matrizSwinger]
      : structuredClone(DEFAULT_MATRIZ_SWINGER);

  for (const defaultRow of DEFAULT_MATRIZ_SWINGER) {
    const exists = matrizSwinger.some(
      (row) => row.id === defaultRow.id || row.esquema === defaultRow.esquema
    );
    if (!exists) {
      matrizSwinger.push(structuredClone(defaultRow));
    }
  }

  return {
    general: { ...defaultConfiguration.general, ...(raw.general || {}) },
    operacion: { ...defaultConfiguration.operacion, ...(raw.operacion || {}) },
    tarifas:
      Array.isArray(raw.tarifas) && raw.tarifas.length > 0
        ? raw.tarifas
        : structuredClone(defaultConfiguration.tarifas),
    esFeriadoHoy:
      typeof raw.esFeriadoHoy === 'boolean'
        ? raw.esFeriadoHoy
        : defaultConfiguration.esFeriadoHoy,
    matrizTarifas,
    matrizSwinger,
    seguridad: { ...defaultConfiguration.seguridad, ...(raw.seguridad || {}) },
    domotica: { ...defaultConfiguration.domotica, ...(raw.domotica || {}) },
  };
}

export async function getConfiguracionAction(): Promise<HotelConfiguracionData> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('configuracion_hotel')
      .select('valor')
      .eq('clave', CONFIG_KEY)
      .maybeSingle();

    if (error || !data || !data.valor) {
      return mergeConfigWithDefaults(null);
    }

    return mergeConfigWithDefaults(
      data.valor as unknown as Partial<HotelConfiguracionData>
    );
  } catch (err) {
    console.error('Error loading hotel configuration:', err);
    return mergeConfigWithDefaults(null);
  }
}

export async function saveConfiguracionAction(
  nuevaConfig: Partial<HotelConfiguracionData>
): Promise<{ success: boolean; message?: string; error?: string; data?: HotelConfiguracionData }> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: 'Acceso denegado: solo el rol ADMIN puede modificar la configuración y las tarifas.',
    };
  }

  const parsed = configuracionPatchSchema.safeParse(nuevaConfig);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ||
        'Los datos de configuración contienen valores inválidos.',
    };
  }

  const validatedConfig = parsed.data as Partial<HotelConfiguracionData>;
  const current = await getConfiguracionAction();
  const merged = mergeConfigWithDefaults({
    ...current,
    ...validatedConfig,
    general: { ...current.general, ...(validatedConfig.general || {}) },
    operacion: { ...current.operacion, ...(validatedConfig.operacion || {}) },
    seguridad: { ...current.seguridad, ...(validatedConfig.seguridad || {}) },
    domotica: { ...current.domotica, ...(validatedConfig.domotica || {}) },
    matrizTarifas: validatedConfig.matrizTarifas ?? current.matrizTarifas,
    matrizSwinger: validatedConfig.matrizSwinger ?? current.matrizSwinger,
    esFeriadoHoy:
      typeof validatedConfig.esFeriadoHoy === 'boolean'
        ? validatedConfig.esFeriadoHoy
        : current.esFeriadoHoy,
  });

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
      console.error('Error saving hotel configuration:', upsertError);
      return {
        success: false,
        error: 'No se pudo guardar la configuración en la base de datos.',
      };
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
    console.error('Error persisting hotel configuration:', error);
    return {
      success: false,
      error: 'Ocurrió un error al guardar la configuración.',
    };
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
  try {
    await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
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
