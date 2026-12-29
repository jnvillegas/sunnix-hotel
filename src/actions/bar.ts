'use server';

import { createClient } from '@/lib/supabase/server';
import {
  AuthorizationError,
  requireOperatorSession,
} from '@/lib/auth/sessionGuard';
import {
  anularConsumoSchema,
  cargarComandaSchema,
  productoUpsertSchema,
} from '@/lib/validation/schemas';
import { toUuidOrNull } from '@/lib/utils/uuid';
import type {
  EstadoSesionOperativa,
  Producto,
  ProductoKioskoResumen,
  CategoriaProducto,
  ConsumoDetallado,
  CargarComandaInput,
  AnularConsumoInput,
  Json,
} from '@/types';
import { revalidatePath } from 'next/cache';

export interface BarActionResult {
  success?: boolean;
  error?: string;
  totalCargado?: number;
}

export interface UpsertProductoInput {
  id?: string;
  nombre: string;
  categoria: CategoriaProducto;
  precio: number;
  precio_costo?: number;
  stock: number;
  activo?: boolean;
}

export interface ProductoAdminResult {
  success?: boolean;
  error?: string;
  producto?: Producto;
}

const PRODUCTO_COLUMNS =
  'id, nombre, categoria, precio, precio_costo, stock, activo, created_at';

function normalizeProductoRow(row: Record<string, unknown>): Producto {
  return {
    id: String(row.id),
    nombre: String(row.nombre || 'Producto'),
    categoria: (row.categoria as CategoriaProducto) || 'KIOSCO',
    precio: Number(row.precio) || 0,
    precio_costo: Number(row.precio_costo ?? 0),
    stock: Number(row.stock ?? 0),
    activo: row.activo !== false,
    created_at: String(row.created_at || new Date().toISOString()),
  };
}

/**
 * Returns the bar/kiosk product catalog from the database.
 */
export async function getProductosAction(includeInactive = false): Promise<Producto[]> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  try {
    const supabase = await createClient();
    let query = supabase
      .from('productos')
      .select(PRODUCTO_COLUMNS)
      .order('categoria', { ascending: true })
      .order('nombre', { ascending: true });

    if (!includeInactive) {
      query = query.eq('activo', true);
    }

    const { data, error } = await query;

    if (error || !data) {
      return [];
    }

    return data.map((row) => normalizeProductoRow(row as unknown as Record<string, unknown>));
  } catch (err) {
    console.error('Error loading products:', err);
    return [];
  }
}

/**
 * [ADMIN] Returns the kiosk catalog with SQL-aggregated units sold and cumulative profit
 * via `rpc_resumen_ventas_kiosko` (bounded by date range, defaulting to the last 90 days in DB).
 */
export async function getProductosKioskoResumenAction(
  includeInactive = true,
  range?: { desde?: string; hasta?: string }
): Promise<ProductoKioskoResumen[]> {
  await requireOperatorSession({ allowedRoles: ['ADMIN'] });

  const ventasPorProducto = new Map<string, { cantidad: number; ganancia: number }>();

  const [productos, rpcResult] = await Promise.all([
    getProductosAction(includeInactive),
    (async () => {
      try {
        const supabase = await createClient();
        return await supabase.rpc('rpc_resumen_ventas_kiosko', {
          p_desde: range?.desde ?? null,
          p_hasta: range?.hasta ?? null,
        });
      } catch (err) {
        console.error('Error loading kiosk sales summary RPC:', err);
        return { data: null, error: err };
      }
    })(),
  ]);

  if (!rpcResult.error && Array.isArray(rpcResult.data)) {
    for (const row of rpcResult.data) {
      ventasPorProducto.set(String(row.producto_id), {
        cantidad: Number(row.unidades_vendidas) || 0,
        ganancia: Number(row.ganancia_neta) || 0,
      });
    }
  }

  return productos.map((prod) => {
    const stats = ventasPorProducto.get(prod.id) || { cantidad: 0, ganancia: 0 };
    const precioVenta = Number(prod.precio) || 0;
    const precioCosto = Number(prod.precio_costo ?? 0);
    return {
      ...prod,
      cantidad_vendida: stats.cantidad,
      ganancia_acumulada: stats.ganancia,
      ganancia_unitaria: precioVenta - precioCosto,
    };
  });
}

/**
 * [ADMIN] Creates or updates a kiosk product.
 */
export async function upsertProductoAction(
  input: UpsertProductoInput
): Promise<ProductoAdminResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado: solo el rol ADMIN puede gestionar el catálogo de Kiosco.' };
  }

  const parsed = productoUpsertSchema.safeParse({
    ...input,
    precio: Number(input.precio),
    precio_costo: input.precio_costo === undefined ? 0 : Number(input.precio_costo),
    stock: Math.floor(Number(input.stock)),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de producto inválidos.',
    };
  }

  const { id, nombre, categoria, precio, precio_costo: precioCosto, stock, activo } = parsed.data;

  try {
    const supabase = await createClient();
    let savedProducto: Producto;

    if (id) {
      const { data, error } = await supabase
        .from('productos')
        .update({
          nombre,
          categoria,
          precio,
          precio_costo: precioCosto,
          stock,
          activo,
        })
        .eq('id', id)
        .select(PRODUCTO_COLUMNS)
        .maybeSingle();

      if (error || !data) {
        console.error('Error updating product:', error);
        return { error: 'No se pudo actualizar el producto en la base de datos.' };
      }

      savedProducto = normalizeProductoRow(data as unknown as Record<string, unknown>);
    } else {
      const { data, error } = await supabase
        .from('productos')
        .insert({
          nombre,
          categoria,
          precio,
          precio_costo: precioCosto,
          stock,
          activo,
        })
        .select(PRODUCTO_COLUMNS)
        .maybeSingle();

      if (error || !data) {
        console.error('Error inserting product:', error);
        return { error: 'No se pudo registrar el producto en la base de datos.' };
      }

      savedProducto = normalizeProductoRow(data as unknown as Record<string, unknown>);
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: id ? 'ACTUALIZACION_PRODUCTO_KIOSCO' : 'ALTA_PRODUCTO_KIOSCO',
      tabla_afectada: 'productos',
      registro_id: toUuidOrNull(savedProducto.id),
      detalles: {
        producto_id: savedProducto.id,
        nombre,
        categoria,
        precio,
        precio_costo: precioCosto,
        stock,
        activo,
        operador: sesion.usuario.nombre_completo,
      } as unknown as Json,
    });

    revalidatePath('/dashboard/configuracion');
    revalidatePath('/dashboard/habitaciones');
    return { success: true, producto: savedProducto };
  } catch (err) {
    console.error('Error persisting product:', err);
    return { error: 'Ocurrió un error inesperado al guardar el producto.' };
  }
}

/**
 * [ADMIN] Activates or pauses a kiosk product.
 */
export async function toggleProductoActivoAction(
  productoId: string,
  activo: boolean
): Promise<ProductoAdminResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado: solo el rol ADMIN puede activar o pausar productos.' };
  }

  const validId = toUuidOrNull(productoId);
  if (!validId) {
    return { error: 'Identificador de producto inválido.' };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from('productos')
      .update({ activo: Boolean(activo) })
      .eq('id', validId);

    if (error) {
      console.error('Error toggling product active state:', error);
      return { error: 'No se pudo actualizar el estado del producto.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: activo ? 'ACTIVACION_PRODUCTO_KIOSCO' : 'PAUSA_PRODUCTO_KIOSCO',
      tabla_afectada: 'productos',
      registro_id: validId,
      detalles: {
        producto_id: validId,
        activo: Boolean(activo),
        operador: sesion.usuario.nombre_completo,
      } as unknown as Json,
    });

    revalidatePath('/dashboard/configuracion');
    revalidatePath('/dashboard/habitaciones');
    return { success: true };
  } catch (err) {
    console.error('Error changing product status:', err);
    return { error: 'Ocurrió un error inesperado al actualizar el estado del producto.' };
  }
}

/**
 * [ADMIN] Deletes a kiosk product if it has no associated sales.
 */
export async function deleteProductoAction(
  productoId: string
): Promise<ProductoAdminResult> {
  let sesion: EstadoSesionOperativa;
  try {
    sesion = await requireOperatorSession({ allowedRoles: ['ADMIN'] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Acceso denegado: solo el rol ADMIN puede eliminar productos.' };
  }

  const validId = toUuidOrNull(productoId);
  if (!validId) {
    return { error: 'Identificador de producto inválido.' };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('productos')
      .delete()
      .eq('id', validId)
      .select('id, nombre')
      .maybeSingle();

    if (error) {
      if (error.code === '23503') {
        return {
          error:
            'No se puede eliminar este producto porque tiene ventas registradas. Podés pausarlo en su lugar.',
        };
      }
      console.error('Error deleting product:', error);
      return { error: 'No se pudo eliminar el producto en la base de datos.' };
    }

    if (!data) {
      return { error: 'El producto no existe o ya fue eliminado.' };
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion.usuario.id,
      accion: 'BAJA_PRODUCTO_KIOSCO',
      tabla_afectada: 'productos',
      registro_id: validId,
      detalles: {
        producto_id: validId,
        nombre: data.nombre,
        operador: sesion.usuario.nombre_completo,
      } as unknown as Json,
    });

    revalidatePath('/dashboard/configuracion');
    revalidatePath('/dashboard/habitaciones');
    return { success: true };
  } catch (err) {
    console.error('Error deleting product:', err);
    return { error: 'Ocurrió un error inesperado al eliminar el producto.' };
  }
}

/**
 * Returns consumptions registered for a stay.
 */
export async function getConsumosEstadiaAction(estadiaId: string): Promise<ConsumoDetallado[]> {
  await requireOperatorSession({
    allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
  });

  const validEstadiaId = toUuidOrNull(estadiaId);
  if (!validEstadiaId) {
    return [];
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('consumos_estadia')
      .select(`
        id,
        estadia_id,
        producto_id,
        cantidad,
        precio_unitario,
        subtotal,
        created_at,
        productos (
          nombre,
          categoria
        )
      `)
      .eq('estadia_id', validEstadiaId);

    if (error || !data) {
      return [];
    }

    return data.map((item) => {
      const prod = Array.isArray(item.productos) ? item.productos[0] : item.productos;
      return {
        id: item.id,
        estadia_id: item.estadia_id,
        producto_id: item.producto_id,
        nombre_producto: prod?.nombre || 'Producto',
        categoria: prod?.categoria || 'KIOSCO',
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
        subtotal: item.subtotal,
        created_at: item.created_at,
      };
    });
  } catch (err) {
    console.error('Error loading stay consumptions:', err);
    return [];
  }
}

/**
 * [BAR-01] Charges a room service / bar order atomically via `rpc_cargar_comanda`.
 */
export async function cargarComandaAction(input: CargarComandaInput): Promise<BarActionResult> {
  try {
    await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Bloqueo Operativo: Debe contar con una caja abierta para imputar consumos.' };
  }

  const parsed = cargarComandaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de comanda inválidos.',
    };
  }

  const { estadiaId, items } = parsed.data;

  try {
    const supabase = await createClient();
    const itemsPayload: Json = items.map((item) => ({
      producto_id: item.productoId,
      cantidad: item.cantidad,
    }));

    const { data, error } = await supabase.rpc('rpc_cargar_comanda', {
      p_estadia_id: estadiaId,
      p_items: itemsPayload,
    });

    if (error) {
      console.error('rpc_cargar_comanda error:', error);
      if (error.message?.toLowerCase().includes('stock insuficiente')) {
        return { error: 'Stock insuficiente para uno o más productos solicitados.' };
      }
      return { error: 'No se pudo cargar la comanda.' };
    }

    const resultObj =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : null;

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/configuracion');
    return {
      success: true,
      totalCargado: Number(resultObj?.total_cargado) || 0,
    };
  } catch (err) {
    console.error('Error charging bar order:', err);
    return { error: 'No se pudo cargar la comanda.' };
  }
}

/**
 * [BAR-02] Audited voiding of a consumption atomically via `rpc_anular_consumo`.
 */
export async function anularConsumoAction(input: AnularConsumoInput): Promise<BarActionResult> {
  try {
    await requireOperatorSession({
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
      requireOpenCaja: true,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { error: err.message };
    }
    return { error: 'Debe tener una caja abierta para anular consumos.' };
  }

  const parsed = anularConsumoSchema.safeParse({
    consumoId: input.consumoId,
    motivo: input.motivo,
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Datos de anulación inválidos.',
    };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc('rpc_anular_consumo', {
      p_consumo_id: parsed.data.consumoId,
      p_motivo: parsed.data.motivo,
    });

    if (error) {
      console.error('rpc_anular_consumo error:', error);
      return { error: 'No se pudo anular el consumo.' };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/configuracion');
    return { success: true };
  } catch (err) {
    console.error('Error voiding consumption:', err);
    return { error: 'Ocurrió un error al anular el consumo.' };
  }
}
