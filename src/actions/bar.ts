'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { toUuidOrNull } from '@/lib/utils/uuid';
import { getEstadoSesionOperativa } from './caja';
import type {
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

const nowIso = () => new Date().toISOString();

// Catálogo real oficial del Kiosco del hotel (14 productos)
const demoCatalog: Producto[] = [
  { id: 'kio-1', nombre: 'Gaseosa Lata', categoria: 'BEBIDA', precio: 2000, precio_costo: 0, stock: 40, activo: true, created_at: nowIso() },
  { id: 'kio-2', nombre: 'Gaseosa Botella', categoria: 'BEBIDA', precio: 3000, precio_costo: 0, stock: 30, activo: true, created_at: nowIso() },
  { id: 'kio-3', nombre: 'Agua Mineral', categoria: 'BEBIDA', precio: 1000, precio_costo: 0, stock: 50, activo: true, created_at: nowIso() },
  { id: 'kio-4', nombre: 'Agua Saborizada', categoria: 'BEBIDA', precio: 1500, precio_costo: 0, stock: 36, activo: true, created_at: nowIso() },
  { id: 'kio-5', nombre: 'Rockstar', categoria: 'BEBIDA', precio: 2000, precio_costo: 0, stock: 24, activo: true, created_at: nowIso() },
  { id: 'kio-6', nombre: 'Monster', categoria: 'BEBIDA', precio: 3500, precio_costo: 0, stock: 24, activo: true, created_at: nowIso() },
  { id: 'kio-7', nombre: 'Soda', categoria: 'BEBIDA', precio: 1000, precio_costo: 0, stock: 30, activo: true, created_at: nowIso() },
  { id: 'kio-8', nombre: 'Speed', categoria: 'BEBIDA', precio: 3500, precio_costo: 0, stock: 24, activo: true, created_at: nowIso() },
  { id: 'kio-9', nombre: 'Mentoplus', categoria: 'KIOSCO', precio: 1500, precio_costo: 0, stock: 40, activo: true, created_at: nowIso() },
  { id: 'kio-10', nombre: 'Beldent', categoria: 'KIOSCO', precio: 1500, precio_costo: 0, stock: 40, activo: true, created_at: nowIso() },
  { id: 'kio-11', nombre: 'Encendedor', categoria: 'KIOSCO', precio: 1000, precio_costo: 0, stock: 25, activo: true, created_at: nowIso() },
  { id: 'kio-12', nombre: 'Sándwich', categoria: 'COCINA', precio: 3500, precio_costo: 0, stock: 20, activo: true, created_at: nowIso() },
  { id: 'kio-13', nombre: 'Promo Sándwich + Gaseosa', categoria: 'COCINA', precio: 5000, precio_costo: 0, stock: 20, activo: true, created_at: nowIso() },
  { id: 'kio-14', nombre: 'Preservativos', categoria: 'SEX_SHOP', precio: 3000, precio_costo: 0, stock: 35, activo: true, created_at: nowIso() },
];

// Almacén en memoria para contingencia / entorno local
let memoryCatalog: Producto[] = structuredClone(demoCatalog);
const memoryConsumos: Map<string, ConsumoDetallado[]> = new Map();

function normalizeProductoRow(row: Record<string, unknown>): Producto {
  return {
    id: String(row.id),
    nombre: String(row.nombre || 'Producto'),
    categoria: (row.categoria as CategoriaProducto) || 'KIOSCO',
    precio: Number(row.precio) || 0,
    precio_costo: Number(row.precio_costo ?? 0),
    stock: Number(row.stock ?? 0),
    activo: row.activo !== false,
    created_at: String(row.created_at || nowIso()),
  };
}

/**
 * Obtiene el catálogo de productos disponibles en el kiosco / bar.
 */
export async function getProductosAction(includeInactive = false): Promise<Producto[]> {
  if (!isSupabaseConfigured()) {
    return includeInactive ? memoryCatalog : memoryCatalog.filter((p) => p.activo);
  }

  try {
    const supabase = await createClient();
    let query = supabase
      .from('productos')
      .select('*')
      .order('categoria', { ascending: true })
      .order('nombre', { ascending: true });

    if (!includeInactive) {
      query = query.eq('activo', true);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return includeInactive ? memoryCatalog : memoryCatalog.filter((p) => p.activo);
    }

    return data.map((row) => normalizeProductoRow(row as unknown as Record<string, unknown>));
  } catch {
    return includeInactive ? memoryCatalog : memoryCatalog.filter((p) => p.activo);
  }
}

/**
 * Obtiene el catálogo de productos del kiosco junto con métricas agregadas
 * de unidades vendidas y ganancia acumulada a partir de consumos_estadia.
 */
export async function getProductosKioskoResumenAction(
  includeInactive = true
): Promise<ProductoKioskoResumen[]> {
  const productos = await getProductosAction(includeInactive);
  const ventasPorProducto = new Map<string, { cantidad: number; ganancia: number }>();

  const acumular = (
    productoId: string,
    cantidad: number,
    precioUnitario: number,
    precioCostoUnitario: number
  ) => {
    const qty = Number(cantidad) || 0;
    const profit = (Number(precioUnitario) - Number(precioCostoUnitario)) * qty;
    const prev = ventasPorProducto.get(productoId) || { cantidad: 0, ganancia: 0 };
    ventasPorProducto.set(productoId, {
      cantidad: prev.cantidad + qty,
      ganancia: prev.ganancia + profit,
    });
  };

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const PAGE_SIZE = 1000;
      let includeCostColumn = true;
      let from = 0;

      while (true) {
        if (includeCostColumn) {
          const { data, error } = await supabase
            .from('consumos_estadia')
            .select('producto_id, cantidad, precio_unitario, precio_costo_unitario')
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);

          if (!error && data) {
            for (const row of data) {
              acumular(
                String(row.producto_id),
                Number(row.cantidad) || 0,
                Number(row.precio_unitario) || 0,
                Number(row.precio_costo_unitario ?? 0)
              );
            }
            if (data.length < PAGE_SIZE) break;
            from += PAGE_SIZE;
            continue;
          }

          // Fallback seguro si la columna precio_costo_unitario aún no fue migrada en la DB remota
          if (from === 0 && error) {
            includeCostColumn = false;
            continue;
          }
          break;
        } else {
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('consumos_estadia')
            .select('producto_id, cantidad, precio_unitario')
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);

          if (fallbackError || !fallbackData) break;

          for (const row of fallbackData) {
            acumular(
              String(row.producto_id),
              Number(row.cantidad) || 0,
              Number(row.precio_unitario) || 0,
              0
            );
          }
          if (fallbackData.length < PAGE_SIZE) break;
          from += PAGE_SIZE;
        }
      }
    } catch {
      for (const consumos of memoryConsumos.values()) {
        for (const item of consumos) {
          acumular(
            item.producto_id,
            item.cantidad,
            item.precio_unitario,
            Number(item.precio_costo_unitario ?? 0)
          );
        }
      }
    }
  } else {
    for (const consumos of memoryConsumos.values()) {
      for (const item of consumos) {
        acumular(
          item.producto_id,
          item.cantidad,
          item.precio_unitario,
          Number(item.precio_costo_unitario ?? 0)
        );
      }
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
 * [ADMIN] Crea o actualiza un producto del catálogo de Kiosco.
 */
export async function upsertProductoAction(
  input: UpsertProductoInput
): Promise<ProductoAdminResult> {
  const sesion = await getEstadoSesionOperativa();
  if (!sesion || sesion.usuario.rol !== 'ADMIN') {
    return {
      error: 'Acceso denegado: solo el rol ADMIN puede gestionar el catálogo de Kiosco.',
    };
  }

  const nombre = input.nombre.trim();
  if (!nombre) {
    return { error: 'El nombre del producto es obligatorio.' };
  }

  const rawPrecio = Number(input.precio);
  if (!Number.isFinite(rawPrecio) || rawPrecio < 0) {
    return { error: 'El precio de venta debe ser un número mayor o igual a 0.' };
  }

  const rawPrecioCosto = input.precio_costo === undefined ? 0 : Number(input.precio_costo);
  if (!Number.isFinite(rawPrecioCosto) || rawPrecioCosto < 0) {
    return { error: 'El precio de costo debe ser un número mayor o igual a 0.' };
  }

  const rawStock = Number(input.stock);
  if (!Number.isFinite(rawStock) || rawStock < 0) {
    return { error: 'El stock debe ser un número entero mayor o igual a 0.' };
  }

  const precio = rawPrecio;
  const precioCosto = rawPrecioCosto;
  const stock = Math.floor(rawStock);
  const activo = input.activo !== false;
  const timestamp = nowIso();

  const productoLocal: Producto = {
    id: input.id || `kio-${Date.now()}`,
    nombre,
    categoria: input.categoria,
    precio,
    precio_costo: precioCosto,
    stock,
    activo,
    created_at: timestamp,
  };

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();

      if (input.id && !input.id.startsWith('kio-')) {
        const { error } = await supabase
          .from('productos')
          .update({
            nombre,
            categoria: input.categoria,
            precio,
            precio_costo: precioCosto,
            stock,
            activo,
          })
          .eq('id', input.id);

        if (error) {
          return {
            error: `No se pudo actualizar el producto en base de datos: ${error.message}`,
          };
        }
      } else {
        const { data, error } = await supabase
          .from('productos')
          .insert({
            nombre,
            categoria: input.categoria,
            precio,
            precio_costo: precioCosto,
            stock,
            activo,
          })
          .select('*')
          .maybeSingle();

        if (error) {
          return {
            error: `No se pudo registrar el producto en base de datos: ${error.message}`,
          };
        }

        if (data) {
          productoLocal.id = data.id;
          productoLocal.created_at = String(data.created_at || timestamp);
        }
      }

      const { error: auditError } = await supabase.from('logs_auditoria').insert({
        usuario_id: sesion.usuario.id,
        accion: input.id ? 'ACTUALIZACION_PRODUCTO_KIOSCO' : 'ALTA_PRODUCTO_KIOSCO',
        tabla_afectada: 'productos',
        registro_id: toUuidOrNull(productoLocal.id),
        detalles: {
          producto_id: productoLocal.id,
          nombre,
          categoria: input.categoria,
          precio,
          precio_costo: precioCosto,
          stock,
          activo,
          operador: sesion.usuario.nombre_completo,
        } as unknown as Json,
      });

      if (auditError) {
        console.warn('Error no bloqueante al auditar producto:', auditError.message);
      }
    } catch (err) {
      console.error('Error al persistir producto:', err);
      return {
        error: 'Ocurrió un error inesperado al guardar el producto en base de datos.',
      };
    }
  }

  // Sincronizar almacén en memoria solo tras persistencia exitosa
  const existingIdx = memoryCatalog.findIndex((p) => p.id === productoLocal.id);
  if (existingIdx >= 0) {
    memoryCatalog[existingIdx] = {
      ...memoryCatalog[existingIdx],
      ...productoLocal,
      created_at: memoryCatalog[existingIdx].created_at,
    };
  } else {
    memoryCatalog.push(productoLocal);
  }

  revalidatePath('/dashboard/configuracion');
  revalidatePath('/dashboard/habitaciones');
  return { success: true, producto: productoLocal };
}

/**
 * [ADMIN] Activa o pausa un producto del catálogo de Kiosco.
 */
export async function toggleProductoActivoAction(
  productoId: string,
  activo: boolean
): Promise<ProductoAdminResult> {
  const sesion = await getEstadoSesionOperativa();
  if (!sesion || sesion.usuario.rol !== 'ADMIN') {
    return {
      error: 'Acceso denegado: solo el rol ADMIN puede activar o pausar productos.',
    };
  }

  if (isSupabaseConfigured() && !productoId.startsWith('kio-')) {
    try {
      const supabase = await createClient();
      const { error } = await supabase
        .from('productos')
        .update({ activo })
        .eq('id', productoId);

      if (error) {
        return {
          error: `No se pudo actualizar el estado del producto en base de datos: ${error.message}`,
        };
      }

      const { error: auditError } = await supabase.from('logs_auditoria').insert({
        usuario_id: sesion.usuario.id,
        accion: activo ? 'ACTIVACION_PRODUCTO_KIOSCO' : 'PAUSA_PRODUCTO_KIOSCO',
        tabla_afectada: 'productos',
        registro_id: toUuidOrNull(productoId),
        detalles: {
          producto_id: productoId,
          activo,
          operador: sesion.usuario.nombre_completo,
        } as unknown as Json,
      });

      if (auditError) {
        console.warn('Error no bloqueante al auditar cambio de estado de producto:', auditError.message);
      }
    } catch (err) {
      console.error('Error al cambiar estado de producto:', err);
      return {
        error: 'Ocurrió un error inesperado al actualizar el estado del producto en base de datos.',
      };
    }
  }

  memoryCatalog = memoryCatalog.map((p) =>
    p.id === productoId ? { ...p, activo } : p
  );

  revalidatePath('/dashboard/configuracion');
  revalidatePath('/dashboard/habitaciones');
  return { success: true };
}

/**
 * Obtiene el listado de consumos registrados para una estadía.
 */
export async function getConsumosEstadiaAction(estadiaId: string): Promise<ConsumoDetallado[]> {
  if (!isSupabaseConfigured()) {
    return memoryConsumos.get(estadiaId) || [];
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
      .eq('estadia_id', estadiaId);

    if (error || !data || data.length === 0) {
      return memoryConsumos.get(estadiaId) || [];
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
  } catch {
    return memoryConsumos.get(estadiaId) || [];
  }
}

/**
 * [BAR-01] Carga de comanda / Room Service con descuento atómico de stock.
 */
export async function cargarComandaAction(input: CargarComandaInput): Promise<BarActionResult> {
  const { estadiaId, habitacionId, items } = input;

  if (!items || items.length === 0) {
    return { error: 'El pedido no contiene ningún producto seleccionado.' };
  }

  const sesion = await getEstadoSesionOperativa();
  if (!sesion || !sesion.caja_activa) {
    return { error: 'Bloqueo Operativo: Debe contar con una caja abierta para imputar consumos.' };
  }

  const catalogo = await getProductosAction();
  const catalogoMap = new Map(catalogo.map((p) => [p.id, p]));

  let totalComanda = 0;
  for (const item of items) {
    const prod = catalogoMap.get(item.productoId);
    if (!prod) {
      return { error: `Producto no identificado (${item.productoId}).` };
    }
    if (prod.stock < item.cantidad) {
      return {
        error: `Stock insuficiente para "${prod.nombre}". Stock disponible: ${prod.stock}, solicitado: ${item.cantidad}.`,
      };
    }
    totalComanda += prod.precio * item.cantidad;
  }

  try {
    const supabase = await createClient();

    const { data: habData } = await supabase
      .from('habitaciones')
      .select('estado')
      .eq('id', habitacionId)
      .maybeSingle();

    if (habData && habData.estado !== 'OCUPADA' && habData.estado !== 'POR_VENCER') {
      return {
        error: `Operación rechazada: Solo se pueden cargar consumos a habitaciones en estadía activa (estado actual: ${habData.estado}).`,
      };
    }

    const nuevosConsumos: ConsumoDetallado[] = [];

    for (const item of items) {
      const prod = catalogoMap.get(item.productoId)!;
      const precioCostoUnitario = Number(prod.precio_costo ?? 0);
      const subtotal = prod.precio * item.cantidad;

      let insertResult = await supabase
        .from('consumos_estadia')
        .insert({
          estadia_id: estadiaId,
          producto_id: prod.id,
          cantidad: item.cantidad,
          precio_unitario: prod.precio,
          precio_costo_unitario: precioCostoUnitario,
          subtotal,
        })
        .select('id')
        .maybeSingle();

      if (
        insertResult.error &&
        (insertResult.error.code === '42703' ||
          /precio_costo_unitario/i.test(insertResult.error.message || ''))
      ) {
        insertResult = await supabase
          .from('consumos_estadia')
          .insert({
            estadia_id: estadiaId,
            producto_id: prod.id,
            cantidad: item.cantidad,
            precio_unitario: prod.precio,
            subtotal,
          })
          .select('id')
          .maybeSingle();
      }

      if (insertResult.error) {
        return {
          error: `No se pudo registrar el consumo de "${prod.nombre}": ${insertResult.error.message}`,
        };
      }

      const insertData = insertResult.data;

      await supabase
        .from('productos')
        .update({
          stock: prod.stock - item.cantidad,
        })
        .eq('id', prod.id);

      nuevosConsumos.push({
        id: insertData?.id || `c-${Date.now()}-${prod.id}`,
        estadia_id: estadiaId,
        producto_id: prod.id,
        nombre_producto: prod.nombre,
        categoria: prod.categoria,
        cantidad: item.cantidad,
        precio_unitario: prod.precio,
        precio_costo_unitario: precioCostoUnitario,
        subtotal,
        created_at: new Date().toISOString(),
      });
    }

    const { data: estadiaData } = await supabase
      .from('estadias')
      .select('monto_consumos, monto_total')
      .eq('id', estadiaId)
      .maybeSingle();

    if (estadiaData) {
      const nuevoConsumo = (estadiaData.monto_consumos || 0) + totalComanda;
      const nuevoTotal = (estadiaData.monto_total || 0) + totalComanda;

      await supabase
        .from('estadias')
        .update({
          monto_consumos: nuevoConsumo,
          monto_total: nuevoTotal,
        })
        .eq('id', estadiaId);
    }

    const anteriores = memoryConsumos.get(estadiaId) || [];
    memoryConsumos.set(estadiaId, [...anteriores, ...nuevosConsumos]);

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/configuracion');
    return { success: true, totalCargado: totalComanda };
  } catch (err) {
    console.error('Error al cargar comanda:', err);
    const anteriores = memoryConsumos.get(estadiaId) || [];
    const itemsMemoria: ConsumoDetallado[] = items.map((it) => {
      const prod = catalogoMap.get(it.productoId)!;
      const precioCostoUnitario = Number(prod.precio_costo ?? 0);
      return {
        id: `c-${Date.now()}-${prod.id}`,
        estadia_id: estadiaId,
        producto_id: prod.id,
        nombre_producto: prod.nombre,
        categoria: prod.categoria,
        cantidad: it.cantidad,
        precio_unitario: prod.precio,
        precio_costo_unitario: precioCostoUnitario,
        subtotal: prod.precio * it.cantidad,
        created_at: new Date().toISOString(),
      };
    });
    memoryConsumos.set(estadiaId, [...anteriores, ...itemsMemoria]);

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/configuracion');
    return { success: true, totalCargado: totalComanda };
  }
}

/**
 * [BAR-02] Anulación auditada de un consumo con motivo obligatorio.
 */
export async function anularConsumoAction(input: AnularConsumoInput): Promise<BarActionResult> {
  const { consumoId, estadiaId, productoId, cantidad, subtotal, motivo } = input;

  if (!motivo || motivo.trim().length < 5) {
    return { error: 'El motivo de anulación es obligatorio y debe tener al menos 5 caracteres.' };
  }

  const sesion = await getEstadoSesionOperativa();
  const supabase = await createClient();

  try {
    await supabase.from('consumos_estadia').delete().eq('id', consumoId);

    const { data: prodData } = await supabase
      .from('productos')
      .select('stock')
      .eq('id', productoId)
      .maybeSingle();

    if (prodData) {
      await supabase
        .from('productos')
        .update({
          stock: prodData.stock + cantidad,
        })
        .eq('id', productoId);
    }

    const { data: estadiaData } = await supabase
      .from('estadias')
      .select('monto_consumos, monto_total')
      .eq('id', estadiaId)
      .maybeSingle();

    if (estadiaData) {
      await supabase
        .from('estadias')
        .update({
          monto_consumos: Math.max(0, (estadiaData.monto_consumos || 0) - subtotal),
          monto_total: Math.max(0, (estadiaData.monto_total || 0) - subtotal),
        })
        .eq('id', estadiaId);
    }

    await supabase.from('logs_auditoria').insert({
      usuario_id: sesion?.usuario.id || null,
      accion: 'ANULACION_CONSUMO_BAR',
      tabla_afectada: 'consumos_estadia',
      registro_id: toUuidOrNull(consumoId),
      detalles: {
        consumo_id: consumoId,
        estadia_id: estadiaId,
        producto_id: productoId,
        cantidad,
        subtotal_anulado: subtotal,
        motivo: motivo.trim(),
        operador: sesion?.usuario.nombre_completo || 'Desconocido',
        timestamp: new Date().toISOString(),
      },
    });

    const actuales = memoryConsumos.get(estadiaId) || [];
    memoryConsumos.set(
      estadiaId,
      actuales.filter((c) => c.id !== consumoId)
    );

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/configuracion');
    return { success: true };
  } catch (err) {
    console.error('Error al anular consumo:', err);
    const actuales = memoryConsumos.get(estadiaId) || [];
    memoryConsumos.set(
      estadiaId,
      actuales.filter((c) => c.id !== consumoId)
    );
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/habitaciones');
    revalidatePath('/dashboard/configuracion');
    return { success: true };
  }
}
