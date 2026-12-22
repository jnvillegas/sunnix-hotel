'use server';

import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getCurrentShift } from '@/lib/shifts/workShifts';
import { toUuidOrNull } from '@/lib/utils/uuid';
import { getHabitacionesRack } from './rack';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type {
  CajaSesion,
  EstadoSesionOperativa,
  Perfil,
  CierreCajaInput,
  ResultadoCierreCaja,
  CierreCajaAuditoriaRow,
  LogAuditoria,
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

// Almacén en memoria para demostración y contingencia local
const memoryCajas: CierreCajaAuditoriaRow[] = [
  {
    id: 'caja-hist-1',
    usuario_id: 'usr-1',
    cajero_nombre: 'Martina Gomez',
    monto_inicial: 20000,
    monto_declarado_efectivo: 45000,
    total_sistema_efectivo: 45000,
    diferencia_efectivo: 0,
    estado: 'CERRADA',
    fecha_apertura: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    fecha_cierre: new Date(Date.now() - 40 * 3600 * 1000).toISOString(),
    observaciones: 'Turno Mañana sin novedades. Cuadre exacto.',
    pase_posta: [],
  },
  {
    id: 'caja-hist-2',
    usuario_id: 'usr-2',
    cajero_nombre: 'Esteban Quito',
    monto_inicial: 25000,
    monto_declarado_efectivo: 80000,
    total_sistema_efectivo: 82000,
    diferencia_efectivo: -2000,
    estado: 'CERRADA',
    fecha_apertura: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    fecha_cierre: new Date(Date.now() - 16 * 3600 * 1000).toISOString(),
    observaciones: 'Faltante de $2.000 en cambio de billetes. Notificado a supervisor.',
    pase_posta: [],
  },
  {
    id: 'caja-hist-3',
    usuario_id: 'usr-3',
    cajero_nombre: 'Lucia Ferreyra',
    monto_inicial: 25000,
    monto_declarado_efectivo: 61500,
    total_sistema_efectivo: 60000,
    diferencia_efectivo: 1500,
    estado: 'CERRADA',
    fecha_apertura: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    fecha_cierre: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    observaciones: 'Sobrante de $1.500 registrado en propina no retirada.',
    pase_posta: [],
  },
];

let demoCajaActiva: CajaSesion | null = {
  id: 'demo-caja-activa',
  usuario_id: 'demo-operador',
  monto_inicial: 25000,
  monto_declarado_efectivo: null,
  total_sistema_efectivo: null,
  diferencia_efectivo: null,
  estado: 'ABIERTA',
  fecha_apertura: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  fecha_cierre: null,
  observaciones: 'Turno Command Center Demo',
  pase_posta: [],
  turno: null,
};

const memoryLogs: LogAuditoria[] = [
  {
    id: 'log-1',
    usuario_id: 'usr-2',
    accion: 'DISCREPANCIA_ARQUEO_CAJA',
    tabla_afectada: 'cajas_sesion',
    registro_id: 'caja-hist-2',
    detalles: {
      diferencia: -2000,
      tipo: 'FALTANTE',
      cajero: 'Esteban Quito',
      declarado: 80000,
      sistema: 82000,
    } as unknown as Json,
    created_at: new Date(Date.now() - 16 * 3600 * 1000).toISOString(),
  },
  {
    id: 'log-2',
    usuario_id: 'usr-2',
    accion: 'CIERRE_CAJA_ARQUEO_CIEGO',
    tabla_afectada: 'cajas_sesion',
    registro_id: 'caja-hist-2',
    detalles: {
      monto_declarado_efectivo: 80000,
      monto_sistema_efectivo: 82000,
      diferencia_efectivo: -2000,
      vouchers_tarjetas: 34500,
      vouchers_qr: 18000,
    } as unknown as Json,
    created_at: new Date(Date.now() - 16 * 3600 * 1000).toISOString(),
  },
  {
    id: 'log-3',
    usuario_id: 'demo-operador',
    accion: 'ANULACION_CONSUMO_BAR',
    tabla_afectada: 'consumos_estadia',
    registro_id: 'c-demo-12',
    detalles: {
      producto: 'Gaseosa Lata',
      cantidad: 1,
      motivo: 'Error de tipeo del operador',
      subtotal_revertido: 2000,
    } as unknown as Json,
    created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
];

/**
 * Construye el snapshot actual de habitaciones ocupadas (Pase de Posta).
 */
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
 * Obtiene las habitaciones actualmente ocupadas para vista previa del Pase de Posta en Cierre de Caja.
 */
export async function getHabitacionesOcupadasPasePostaAction(): Promise<PasePostaItem[]> {
  return buildPasePostaSnapshot();
}

/**
 * Obtiene el Pase de Posta del último turno cerrado para mostrarlo al abrir el turno entrante.
 */
export async function getUltimoPasePostaAction(): Promise<UltimoPasePostaResumen | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from('cajas_sesion')
        .select(`
          id,
          fecha_cierre,
          pase_posta,
          perfiles (
            nombre_completo
          )
        `)
        .eq('estado', 'CERRADA')
        .order('fecha_cierre', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        const habitaciones = parsePasePosta(data.pase_posta);
        const perfilObj = Array.isArray(data.perfiles) ? data.perfiles[0] : data.perfiles;
        if (habitaciones.length > 0) {
          return {
            cajaSesionId: data.id,
            fechaCierre: data.fecha_cierre,
            cajeroSaliente: perfilObj?.nombre_completo || 'Turno anterior',
            habitaciones,
          };
        }
        return null;
      }

      // Fallback si la columna pase_posta aún no existe: buscar en logs_auditoria
      if (error && isMissingColumnError(error)) {
        const { data: logData } = await supabase
          .from('logs_auditoria')
          .select('registro_id, created_at, detalles')
          .eq('accion', 'CIERRE_CAJA_ARQUEO_CIEGO')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (logData && logData.detalles && typeof logData.detalles === 'object') {
          const det = logData.detalles as Record<string, unknown>;
          const habitaciones = parsePasePosta(det.pase_posta);
          if (habitaciones.length > 0) {
            return {
              cajaSesionId: logData.registro_id || 'ultimo-cierre',
              fechaCierre: logData.created_at,
              cajeroSaliente: String(det.cajero || 'Turno anterior'),
              habitaciones,
            };
          }
        }
      }
    } catch {
      // Continuar con fallback en memoria
    }
  }

  const ultimoCerrado = memoryCajas.find(
    (c) => c.estado === 'CERRADA' && c.pase_posta && c.pase_posta.length > 0
  );
  if (ultimoCerrado && ultimoCerrado.pase_posta) {
    return {
      cajaSesionId: ultimoCerrado.id,
      fechaCierre: ultimoCerrado.fecha_cierre,
      cajeroSaliente: ultimoCerrado.cajero_nombre,
      habitaciones: ultimoCerrado.pase_posta,
    };
  }

  return null;
}

const readEstadoSesionOperativa = cache(
  async (): Promise<EstadoSesionOperativa | null> => {
    const cookieStore = await cookies();
    const isDemo = cookieStore.get('sunnix_demo_session')?.value === 'true';

    if (isDemo || !isSupabaseConfigured()) {
      return {
        usuario: {
          id: 'demo-operador',
          nombre_completo: 'Javier Nicolas (Tech Lead)',
          rol: 'ADMIN',
          activo: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        caja_activa: demoCajaActiva,
        bloqueado_por_caja: !demoCajaActiva || demoCajaActiva.estado !== 'ABIERTA',
      };
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    // Obtener perfil del usuario y caja ABIERTA en paralelo
    const [{ data: perfilData }, { data: cajaData }] = await Promise.all([
      supabase
        .from('perfiles')
        .select('*')
        .eq('id', user.id)
        .single(),
      supabase
        .from('cajas_sesion')
        .select('*')
        .eq('usuario_id', user.id)
        .eq('estado', 'ABIERTA')
        .maybeSingle(),
    ]);

    const perfil = perfilData as Perfil | null;

    const usuarioPerfil: Perfil = perfil || {
      id: user.id,
      nombre_completo: user.user_metadata?.nombre_completo || user.email || 'Operador',
      rol: 'ADMIN',
      activo: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const cajaActiva = (cajaData as CajaSesion | null) || null;

    const requiereCaja = usuarioPerfil.rol === 'RECEPCIONISTA' || usuarioPerfil.rol === 'ADMIN';
    const bloqueado_por_caja = requiereCaja && (!cajaActiva || cajaActiva.estado !== 'ABIERTA');

    return {
      usuario: usuarioPerfil,
      caja_activa: cajaActiva,
      bloqueado_por_caja,
    };
  }
);

/**
 * Obtiene el estado de sesión operativa del usuario actual.
 */
export async function getEstadoSesionOperativa(): Promise<EstadoSesionOperativa | null> {
  return readEstadoSesionOperativa();
}

/**
 * Registra la apertura de turno de caja (Proceso [CAJA-01]).
 */
export async function abrirCajaAction(formData: FormData): Promise<CajaActionResult> {
  const montoInicialRaw = formData.get('monto_inicial');
  const observaciones = (formData.get('observaciones') as string) || null;

  const monto_inicial = Number(montoInicialRaw);

  if (isNaN(monto_inicial) || monto_inicial < 0) {
    return { error: 'El monto inicial debe ser un número mayor o igual a 0.' };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const cookieStore = await cookies();
  const isDemo = cookieStore.get('sunnix_demo_session')?.value === 'true';

  if (!user && !isDemo) {
    return { error: 'No autenticado. Por favor inicie sesión.' };
  }

  const userId = user?.id || 'demo-operador';
  const turnoActual = getCurrentShift().id;
  const fechaAperturaIso = new Date().toISOString();

  try {
    const { data: cajaExistente } = await supabase
      .from('cajas_sesion')
      .select('id')
      .eq('usuario_id', userId)
      .eq('estado', 'ABIERTA')
      .maybeSingle();

    if (cajaExistente) {
      redirect('/dashboard');
    }

    const baseInsert = {
      usuario_id: userId,
      monto_inicial,
      estado: 'ABIERTA' as const,
      fecha_apertura: fechaAperturaIso,
      observaciones,
    };

    const { error: insertErr } = await supabase.from('cajas_sesion').insert({
      ...baseInsert,
      turno: turnoActual,
    });

    if (insertErr && isMissingColumnError(insertErr)) {
      await supabase.from('cajas_sesion').insert(baseInsert);
    }
  } catch (err) {
    console.warn('Apertura de caja en modo offline/fallback:', err);
  }

  demoCajaActiva = {
    id: `caja-${Date.now()}`,
    usuario_id: userId,
    monto_inicial,
    monto_declarado_efectivo: null,
    total_sistema_efectivo: null,
    diferencia_efectivo: null,
    estado: 'ABIERTA',
    fecha_apertura: fechaAperturaIso,
    fecha_cierre: null,
    observaciones: observaciones || 'Apertura de turno',
    pase_posta: [],
    turno: turnoActual,
  };

  redirect('/dashboard');
}

/**
 * [CAJA-03] / [CAJA-04] / [CAJA-05] Cierre de Caja Ciega, Pase de Posta y Sellado Inmutable de Turno.
 */
export async function cerrarCajaCiegaAction(input: CierreCajaInput): Promise<ResultadoCierreCaja> {
  const { cajaSesionId, billetes, totalVouchersTarjetas, totalVouchersQR = 0, observaciones } = input;

  if (!cajaSesionId) {
    return { error: 'Identificador de sesión de caja no válido.' };
  }

  const montoDeclaradoEfectivo = billetes.reduce((acc, item) => {
    const cant = Math.max(0, Math.floor(Number(item.cantidad) || 0));
    const denom = Number(item.denominacion) || 0;
    return acc + cant * denom;
  }, 0);

  const sesion = await getEstadoSesionOperativa();
  const supabase = await createClient();

  const fechaCierreIso = new Date().toISOString();
  let montoSistemaEfectivo = 0;
  let totalSistemaTarjetas = 0;
  let montoInicialSesion = 25000;

  // Server-side snapshot of currently occupied rooms (Shift Handover / Pase de Posta)
  const pasePosta = await buildPasePostaSnapshot();

  try {
    const { data: cajaData } = await supabase
      .from('cajas_sesion')
      .select('*')
      .eq('id', cajaSesionId)
      .maybeSingle();

    if (cajaData) {
      montoInicialSesion = Number(cajaData.monto_inicial) || 0;
    } else if (demoCajaActiva) {
      montoInicialSesion = demoCajaActiva.monto_inicial;
    }

    const { data: pagosData } = await supabase
      .from('pagos_estadia')
      .select('monto, metodo')
      .eq('caja_sesion_id', cajaSesionId);

    const totalCobrosEfectivo = (pagosData || []).reduce(
      (sum, p) => (p.metodo === 'EFECTIVO' ? sum + (Number(p.monto) || 0) : sum),
      0
    );

    totalSistemaTarjetas = (pagosData || []).reduce(
      (sum, p) => (p.metodo !== 'EFECTIVO' ? sum + (Number(p.monto) || 0) : sum),
      0
    );

    montoSistemaEfectivo = montoInicialSesion + totalCobrosEfectivo;
    const diferenciaEfectivo = montoDeclaradoEfectivo - montoSistemaEfectivo;
    const diferenciaTarjetas = totalVouchersTarjetas - totalSistemaTarjetas;

    // 5. Update cash register session to CERRADA (resilient if pase_posta column does not exist yet)
    const baseUpdate = {
      monto_declarado_efectivo: montoDeclaradoEfectivo,
      total_sistema_efectivo: montoSistemaEfectivo,
      diferencia_efectivo: diferenciaEfectivo,
      estado: 'CERRADA' as const,
      fecha_cierre: fechaCierreIso,
      observaciones: observaciones?.trim() || null,
    };

    const { error: updateErr } = await supabase
      .from('cajas_sesion')
      .update({
        ...baseUpdate,
        pase_posta: JSON.parse(JSON.stringify(pasePosta)) as Json,
      })
      .eq('id', cajaSesionId);

    if (updateErr && isMissingColumnError(updateErr)) {
      await supabase.from('cajas_sesion').update(baseUpdate).eq('id', cajaSesionId);
    }

    // 6. Record immutable closing audit log including cash, card vouchers, and Shift Handover
    const auditDetails: Json = {
      caja_sesion_id: cajaSesionId,
      billetes_desglose: billetes as unknown as Json,
      total_declarado_efectivo: montoDeclaradoEfectivo,
      total_sistema_efectivo: montoSistemaEfectivo,
      diferencia_efectivo: diferenciaEfectivo,
      total_sistema_tarjetas: totalSistemaTarjetas,
      total_vouchers_tarjetas: totalVouchersTarjetas,
      diferencia_tarjetas: diferenciaTarjetas,
      total_vouchers_qr: totalVouchersQR,
      observaciones: observaciones || null,
      cajero: sesion?.usuario.nombre_completo || 'Operador',
      pase_posta_count: pasePosta.length,
      pase_posta: JSON.parse(JSON.stringify(pasePosta)) as Json,
    };

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion?.usuario.id || null,
      accion: 'CIERRE_CAJA_ARQUEO_CIEGO',
      tabla_afectada: 'cajas_sesion',
      registro_id: toUuidOrNull(cajaSesionId),
      detalles: auditDetails,
    });

    if (diferenciaEfectivo !== 0) {
      await supabase.from('logs_auditoria').insert({
        usuario_id: sesion?.usuario.id || null,
        accion: 'DISCREPANCIA_ARQUEO_CAJA',
        tabla_afectada: 'cajas_sesion',
        registro_id: toUuidOrNull(cajaSesionId),
        detalles: {
          caja_sesion_id: cajaSesionId,
          diferencia_efectivo: diferenciaEfectivo,
          tipo: diferenciaEfectivo < 0 ? 'FALTANTE' : 'SOBRANTE',
          monto_declarado_efectivo: montoDeclaradoEfectivo,
          total_sistema_efectivo: montoSistemaEfectivo,
          cajero: sesion?.usuario.nombre_completo || 'Operador',
        } as unknown as Json,
      });
    }

    // Persistir en memoria local para demo/contingencia
    const nuevaFilaHistorial: CierreCajaAuditoriaRow = {
      id: cajaSesionId,
      usuario_id: sesion?.usuario.id || 'demo-operador',
      cajero_nombre: sesion?.usuario.nombre_completo || 'Javier Nicolas (Tech Lead)',
      monto_inicial: montoInicialSesion,
      monto_declarado_efectivo: montoDeclaradoEfectivo,
      total_sistema_efectivo: montoSistemaEfectivo,
      diferencia_efectivo: diferenciaEfectivo,
      estado: 'CERRADA',
      fecha_apertura: demoCajaActiva?.fecha_apertura || new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      fecha_cierre: fechaCierreIso,
      observaciones: observaciones || null,
      pase_posta: pasePosta,
    };
    memoryCajas.unshift(nuevaFilaHistorial);

    memoryLogs.unshift({
      id: `log-${Date.now()}`,
      usuario_id: sesion?.usuario.id || 'demo-operador',
      accion: 'CIERRE_CAJA_ARQUEO_CIEGO',
      tabla_afectada: 'cajas_sesion',
      registro_id: cajaSesionId,
      detalles: auditDetails,
      created_at: fechaCierreIso,
    });

    if (diferenciaEfectivo !== 0) {
      memoryLogs.unshift({
        id: `log-disc-${Date.now()}`,
        usuario_id: sesion?.usuario.id || 'demo-operador',
        accion: 'DISCREPANCIA_ARQUEO_CAJA',
        tabla_afectada: 'cajas_sesion',
        registro_id: cajaSesionId,
        detalles: {
          diferencia_efectivo: diferenciaEfectivo,
          tipo: diferenciaEfectivo < 0 ? 'FALTANTE' : 'SOBRANTE',
          monto_declarado_efectivo: montoDeclaradoEfectivo,
          total_sistema_efectivo: montoSistemaEfectivo,
          cajero: sesion?.usuario.nombre_completo || 'Operador',
        } as unknown as Json,
        created_at: fechaCierreIso,
      });
    }

    demoCajaActiva = null;

    const cookieStore = await cookies();
    cookieStore.delete('sunnix_demo_session');

    try {
      await supabase.auth.signOut();
    } catch {
      // Ignorar si no había sesión remota activa
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/caja');
    revalidatePath('/dashboard/auditoria');
    revalidatePath('/caja/cierre');
    revalidatePath('/caja/apertura');

    return {
      success: true,
      cajaSesionId,
      montoDeclaradoEfectivo,
      montoSistemaEfectivo,
      diferenciaEfectivo,
      totalSistemaTarjetas,
      diferenciaTarjetas,
    };
  } catch (err) {
    console.error('Error al cerrar caja ciega:', err);
    const diferenciaEfectivo = montoDeclaradoEfectivo - montoSistemaEfectivo;
    const diferenciaTarjetas = totalVouchersTarjetas - totalSistemaTarjetas;

    memoryCajas.unshift({
      id: cajaSesionId,
      usuario_id: sesion?.usuario.id || 'demo-operador',
      cajero_nombre: sesion?.usuario.nombre_completo || 'Operador',
      monto_inicial: montoInicialSesion,
      monto_declarado_efectivo: montoDeclaradoEfectivo,
      total_sistema_efectivo: montoSistemaEfectivo,
      diferencia_efectivo: diferenciaEfectivo,
      estado: 'CERRADA',
      fecha_apertura: demoCajaActiva?.fecha_apertura || new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      fecha_cierre: fechaCierreIso,
      observaciones: observaciones || null,
      pase_posta: pasePosta,
    });

    const cookieStore = await cookies();
    cookieStore.delete('sunnix_demo_session');
    demoCajaActiva = null;

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/caja');
    revalidatePath('/caja/apertura');
    return {
      success: true,
      cajaSesionId,
      montoDeclaradoEfectivo,
      montoSistemaEfectivo,
      diferenciaEfectivo,
      totalSistemaTarjetas,
      diferenciaTarjetas,
    };
  }
}

/**
 * Consulta el historial de cajas y arqueos para el módulo de Auditoría Gerencial (Admin).
 */
export async function getHistorialCajasAction(): Promise<CierreCajaAuditoriaRow[]> {
  if (!isSupabaseConfigured()) {
    return memoryCajas;
  }

  const supabase = await createClient();

  try {
    let rows: Array<{
      id: string;
      usuario_id: string;
      monto_inicial: number;
      monto_declarado_efectivo: number | null;
      total_sistema_efectivo: number | null;
      diferencia_efectivo: number | null;
      estado: 'ABIERTA' | 'CERRADA';
      fecha_apertura: string;
      fecha_cierre: string | null;
      observaciones: string | null;
      pase_posta?: unknown;
      perfiles?: { nombre_completo: string } | Array<{ nombre_completo: string }> | null;
    }> | null = null;

    const fullQuery = await supabase
      .from('cajas_sesion')
      .select(`
        id,
        usuario_id,
        monto_inicial,
        monto_declarado_efectivo,
        total_sistema_efectivo,
        diferencia_efectivo,
        estado,
        fecha_apertura,
        fecha_cierre,
        observaciones,
        pase_posta,
        perfiles (
          nombre_completo
        )
      `)
      .order('fecha_apertura', { ascending: false });

    if (fullQuery.error && isMissingColumnError(fullQuery.error)) {
      const fallbackQuery = await supabase
        .from('cajas_sesion')
        .select(`
          id,
          usuario_id,
          monto_inicial,
          monto_declarado_efectivo,
          total_sistema_efectivo,
          diferencia_efectivo,
          estado,
          fecha_apertura,
          fecha_cierre,
          observaciones,
          perfiles (
            nombre_completo
          )
        `)
        .order('fecha_apertura', { ascending: false });
      rows = fallbackQuery.data;
    } else if (!fullQuery.error) {
      rows = fullQuery.data;
    }

    if (!rows || rows.length === 0) {
      return memoryCajas;
    }

    return rows.map((item) => {
      const perfilObj = Array.isArray(item.perfiles) ? item.perfiles[0] : item.perfiles;
      return {
        id: item.id,
        usuario_id: item.usuario_id,
        cajero_nombre: perfilObj?.nombre_completo || 'Operador',
        monto_inicial: item.monto_inicial,
        monto_declarado_efectivo: item.monto_declarado_efectivo,
        total_sistema_efectivo: item.total_sistema_efectivo,
        diferencia_efectivo: item.diferencia_efectivo,
        estado: item.estado,
        fecha_apertura: item.fecha_apertura,
        fecha_cierre: item.fecha_cierre,
        observaciones: item.observaciones,
        pase_posta: parsePasePosta(item.pase_posta),
      };
    });
  } catch {
    return memoryCajas;
  }
}

/**
 * Consulta la bitácora de logs de auditoría para el módulo de Auditoría Gerencial (Admin).
 */
export async function getLogsAuditoriaAction(): Promise<LogAuditoria[]> {
  if (!isSupabaseConfigured()) {
    return memoryLogs;
  }

  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from('logs_auditoria')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data || data.length === 0) {
      return memoryLogs;
    }

    return data as LogAuditoria[];
  } catch {
    return memoryLogs;
  }
}
