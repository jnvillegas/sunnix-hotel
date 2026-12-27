'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import { movimientoCajaSchema } from '@/lib/validation/schemas';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import type {
  EstadoSesionOperativa,
  IngresosEgresosPageData,
  MovimientoFinancieroItem,
} from '@/types';
import { revalidatePath } from 'next/cache';

const CATEGORY_LABELS: Record<MovimientoFinancieroItem['categoria'], string> = {
  ESTADIAS: 'Estadías',
  BAR_ROOM_SERVICE: 'Bar & Room Service',
  INSUMOS: 'Insumos & Limpieza',
  SERVICIOS: 'Servicios',
  MANTENIMIENTO: 'Mantenimiento & Obras',
  RETIRO_CAJA: 'Retiros & Remesas',
  OTROS: 'Otros',
};

function formatDateAndHour(isoDate: string): { fechaStr: string; horaStr: string } {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { fechaStr: '--/--/----', horaStr: '--:--' };
  }

  const fechaStr = parsed.toLocaleDateString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const horaStr = parsed.toLocaleTimeString('es-AR', {
    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  return { fechaStr, horaStr };
}

function normalizeCategory(
  raw: unknown
): MovimientoFinancieroItem['categoria'] {
  if (typeof raw === 'string' && raw in CATEGORY_LABELS) {
    return raw as MovimientoFinancieroItem['categoria'];
  }
  return 'OTROS';
}

export async function getIngresosEgresosAction(): Promise<IngresosEgresosPageData> {
  const sesion = await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  const supabase = await createClient();
  const timedMovimientos: Array<{ timestamp: number; item: MovimientoFinancieroItem }> = [];

  try {
    let pagosQuery = supabase
      .from('pagos_estadia')
      .select(`
        id,
        metodo,
        monto,
        created_at,
        caja_sesion_id,
        estadias (
          tipo_turno,
          habitaciones (
            numero
          )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (sesion.usuario.rol === 'RECEPCIONISTA' && sesion.caja_activa) {
      pagosQuery = pagosQuery.eq('caja_sesion_id', sesion.caja_activa.id);
    }

    const { data: pagosData } = await pagosQuery;

    for (const pago of pagosData || []) {
      const estadiaObj = Array.isArray(pago.estadias) ? pago.estadias[0] : pago.estadias;
      const habObj = estadiaObj?.habitaciones
        ? Array.isArray(estadiaObj.habitaciones)
          ? estadiaObj.habitaciones[0]
          : estadiaObj.habitaciones
        : null;
      const { fechaStr, horaStr } = formatDateAndHour(pago.created_at);

      timedMovimientos.push({
        timestamp: new Date(pago.created_at).getTime() || 0,
        item: {
          id: pago.id,
          fechaStr,
          horaStr,
          tipo: 'INGRESO',
          categoria: 'ESTADIAS',
          categoriaNombre: CATEGORY_LABELS.ESTADIAS,
          concepto:
            estadiaObj?.tipo_turno === 'PERNOCTE'
              ? 'Cobro de estadía pernocte'
              : 'Cobro de estadía',
          habitacionNumero: habObj?.numero,
          medioPago: pago.metodo === 'EFECTIVO' ? 'Efectivo' : 'Tarjeta',
          monto: Number(pago.monto) || 0,
          usuarioNombre: sesion.usuario.nombre_completo,
        },
      });
    }

    let movQuery = supabase
      .from('movimientos_caja')
      .select(`
        id,
        tipo,
        categoria,
        concepto,
        metodo_pago,
        monto,
        comprobante_numero,
        created_at,
        usuario_id,
        perfiles (
          nombre_completo
        )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (sesion.usuario.rol === 'RECEPCIONISTA') {
      movQuery = movQuery.eq('usuario_id', sesion.usuario.id);
    }

    const { data: movData } = await movQuery;

    for (const mov of movData || []) {
      const monto = Number(mov.monto) || 0;
      if (monto <= 0) continue;

      const categoria = normalizeCategory(mov.categoria);
      const { fechaStr, horaStr } = formatDateAndHour(mov.created_at);
      const perfilObj = Array.isArray(mov.perfiles) ? mov.perfiles[0] : mov.perfiles;

      timedMovimientos.push({
        timestamp: new Date(mov.created_at).getTime() || 0,
        item: {
          id: mov.id,
          fechaStr,
          horaStr,
          tipo: mov.tipo === 'EGRESO' ? 'EGRESO' : 'INGRESO',
          categoria,
          categoriaNombre: CATEGORY_LABELS[categoria],
          concepto: mov.concepto,
          medioPago: mov.metodo_pago === 'EFECTIVO' ? 'Efectivo' : 'Tarjeta',
          comprobanteNumero: mov.comprobante_numero || undefined,
          monto,
          usuarioNombre: perfilObj?.nombre_completo || 'Operador',
        },
      });
    }
  } catch (err) {
    console.error('Error loading treasury movements:', err);
  }

  timedMovimientos.sort((a, b) => b.timestamp - a.timestamp);
  const movimientos = timedMovimientos.map((m) => m.item);

  const totalIngresos = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((sum, m) => sum + m.monto, 0);
  const totalEgresos = movimientos
    .filter((m) => m.tipo === 'EGRESO')
    .reduce((sum, m) => sum + m.monto, 0);
  const balanceNeto = totalIngresos - totalEgresos;
  const margenOperativo =
    totalIngresos > 0 ? Number(((balanceNeto / totalIngresos) * 100).toFixed(1)) : 0;

  return {
    kpis: {
      totalIngresos,
      totalEgresos,
      balanceNeto,
      margenOperativo,
    },
    movimientos,
  };
}

export async function registrarMovimientoExtraordinarioAction(input: {
  tipo: 'INGRESO' | 'EGRESO';
  categoria: string;
  concepto: string;
  monto: number;
  medioPago: 'Efectivo' | 'Tarjeta';
  comprobanteNumero?: string;
  habitacionNumero?: string;
}) {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Debe tener una caja abierta para registrar movimientos.' };
  }

  const parsed = movimientoCajaSchema.safeParse({
    ...input,
    monto: Number(input.monto),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Datos del movimiento inválidos.',
    };
  }

  const supabase = await createClient();

  try {
    const metodoPagoDb =
      parsed.data.medioPago === 'Efectivo' ? 'EFECTIVO' : 'TARJETA_DEBITO';

    const { data: inserted, error } = await supabase
      .from('movimientos_caja')
      .insert({
        caja_sesion_id: sesion.caja_activa!.id,
        usuario_id: sesion.usuario.id,
        tipo: parsed.data.tipo,
        categoria: parsed.data.categoria,
        concepto: parsed.data.concepto,
        metodo_pago: metodoPagoDb,
        monto: parsed.data.monto,
        comprobante_numero: parsed.data.comprobanteNumero || null,
        es_extraordinario: true,
      })
      .select('id')
      .single();

    if (error || !inserted) {
      console.error('Error recording treasury movement:', error);
      return { success: false, error: 'No se pudo guardar el movimiento.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion:
        parsed.data.tipo === 'INGRESO'
          ? 'REGISTRO_INGRESO_TESORERIA'
          : 'REGISTRO_EGRESO_TESORERIA',
      tabla_afectada: 'movimientos_caja',
      registro_id: inserted.id,
      detalles: {
        ...parsed.data,
        operador: sesion.usuario.nombre_completo,
      },
    });

    revalidatePath('/dashboard/ingresos-egresos');
    revalidatePath('/dashboard/caja');

    return { success: true, message: 'Movimiento registrado con éxito' };
  } catch (error) {
    console.error('Error recording extraordinary movement:', error);
    return { success: false, error: 'No se pudo guardar el movimiento.' };
  }
}
