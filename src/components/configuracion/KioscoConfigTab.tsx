'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import type { ProductoKioskoResumen, CategoriaProducto } from '@/types';
import { upsertProductoAction, toggleProductoActivoAction } from '@/actions/bar';
import {
  ShoppingBag,
  Plus,
  Save,
  CheckCircle2,
  AlertCircle,
  Power,
  TrendingUp,
  Package,
  Layers,
  DollarSign,
} from 'lucide-react';

interface KioscoConfigTabProps {
  initialProductos: ProductoKioskoResumen[];
}

const CATEGORIAS: Array<{ value: CategoriaProducto; label: string }> = [
  { value: 'BEBIDA', label: 'Bebidas' },
  { value: 'KIOSCO', label: 'Kiosco' },
  { value: 'COCINA', label: 'Cocina / Comidas' },
  { value: 'SEX_SHOP', label: 'Sex Shop / Preservativos' },
  { value: 'AMENITY', label: 'Amenities' },
];

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function formatMoney(value: number): string {
  const abs = Math.abs(value);
  const formatted = currencyFormatter.format(abs);
  return value < 0 ? `-$${formatted}` : `$${formatted}`;
}

function getMarginPercent(precioVenta: number, precioCosto: number): number | null {
  if (precioVenta <= 0) return null;
  return Math.round(((precioVenta - precioCosto) / precioVenta) * 100);
}

export function KioscoConfigTab({ initialProductos }: KioscoConfigTabProps) {
  const [productos, setProductos] = useState<ProductoKioskoResumen[]>(initialProductos);

  useEffect(() => {
    setProductos(initialProductos);
  }, [initialProductos]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState<CategoriaProducto>('BEBIDA');
  const [nuevoPrecioCosto, setNuevoPrecioCosto] = useState<number>(0);
  const [nuevoPrecioVenta, setNuevoPrecioVenta] = useState<number>(1500);
  const [nuevoStock, setNuevoStock] = useState<number>(20);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const nuevoMargenUnitario = nuevoPrecioVenta - nuevoPrecioCosto;
  const nuevoMargenPct = getMarginPercent(nuevoPrecioVenta, nuevoPrecioCosto);

  const resumen = useMemo(() => {
    let activos = 0;
    let totalVendidos = 0;
    let totalStockUnidades = 0;
    let stockValorCosto = 0;
    let stockValorVenta = 0;
    let gananciaAcumuladaTotal = 0;

    for (const prod of productos) {
      if (prod.activo) activos += 1;
      const qty = Number(prod.cantidad_vendida) || 0;
      const stock = Number(prod.stock) || 0;
      const costo = Number(prod.precio_costo) || 0;
      const venta = Number(prod.precio) || 0;

      totalVendidos += qty;
      totalStockUnidades += stock;
      stockValorCosto += stock * costo;
      stockValorVenta += stock * venta;
      gananciaAcumuladaTotal += Number(prod.ganancia_acumulada) || 0;
    }

    return {
      activos,
      total: productos.length,
      totalVendidos,
      totalStockUnidades,
      stockValorCosto,
      stockValorVenta,
      gananciaAcumuladaTotal,
    };
  }, [productos]);

  const handleFieldChange = (
    id: string,
    field: 'nombre' | 'categoria' | 'precio' | 'precio_costo' | 'stock',
    value: string | number
  ) => {
    setProductos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, [field]: value };
        if (field === 'precio' || field === 'precio_costo') {
          updated.ganancia_unitaria =
            (Number(updated.precio) || 0) - (Number(updated.precio_costo) || 0);
        }
        return updated;
      })
    );
  };

  const handleSaveRow = (prod: ProductoKioskoResumen) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertProductoAction({
        id: prod.id,
        nombre: prod.nombre,
        categoria: prod.categoria,
        precio: prod.precio,
        precio_costo: prod.precio_costo,
        stock: prod.stock,
        activo: prod.activo,
      });

      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        if (res.producto) {
          const saved = res.producto;
          setProductos((prev) =>
            prev.map((p) =>
              p.id === prod.id
                ? {
                    ...saved,
                    cantidad_vendida: p.cantidad_vendida,
                    ganancia_acumulada: p.ganancia_acumulada,
                    ganancia_unitaria: saved.precio - saved.precio_costo,
                  }
                : p
            )
          );
        }
        setFeedback({
          type: 'success',
          text: `Producto "${res.producto?.nombre ?? prod.nombre}" actualizado correctamente.`,
        });
      }
    });
  };

  const handleToggleActivo = (prod: ProductoKioskoResumen) => {
    setFeedback(null);
    const nextState = !prod.activo;
    startTransition(async () => {
      const res = await toggleProductoActivoAction(prod.id, nextState);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setProductos((prev) =>
          prev.map((p) => (p.id === prod.id ? { ...p, activo: nextState } : p))
        );
        setFeedback({
          type: 'success',
          text: `Producto "${prod.nombre}" ${nextState ? 'activado' : 'pausado'}.`,
        });
      }
    });
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await upsertProductoAction({
        nombre: nuevoNombre.trim(),
        categoria: nuevaCategoria,
        precio: nuevoPrecioVenta,
        precio_costo: nuevoPrecioCosto,
        stock: nuevoStock,
        activo: true,
      });

      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else if (res.producto) {
        const created: ProductoKioskoResumen = {
          ...res.producto,
          cantidad_vendida: 0,
          ganancia_acumulada: 0,
          ganancia_unitaria: res.producto.precio - res.producto.precio_costo,
        };
        setProductos((prev) => [...prev, created]);
        setNuevoNombre('');
        setNuevoPrecioCosto(0);
        setNuevoPrecioVenta(1500);
        setNuevoStock(20);
        setFeedback({
          type: 'success',
          text: `Producto "${res.producto.nombre}" agregado al catálogo.`,
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Resumen operativo del Kiosco */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Productos Activos</span>
            <Package className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-mono font-bold text-white">{resumen.activos}</span>
            <span className="text-xs text-zinc-400 font-mono">de {resumen.total} en catálogo</span>
          </div>
        </div>

        <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Unidades Vendidas</span>
            <ShoppingBag className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-mono font-bold text-white">
              {resumen.totalVendidos}
            </span>
            <span className="text-xs text-zinc-400">en consumos registrados</span>
          </div>
        </div>

        <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Stock Valorizado</span>
            <Layers className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 space-y-0.5">
            <div className="text-sm font-mono font-bold text-white">
              Venta: {formatMoney(resumen.stockValorVenta)}
            </div>
            <div className="text-[11px] font-mono text-zinc-400">
              Costo: {formatMoney(resumen.stockValorCosto)} ({resumen.totalStockUnidades} u.)
            </div>
          </div>
        </div>

        <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Ganancia Acumulada</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-xl font-mono font-bold ${
                resumen.gananciaAcumuladaTotal > 0
                  ? 'text-emerald-400'
                  : resumen.gananciaAcumuladaTotal < 0
                    ? 'text-rose-400'
                    : 'text-zinc-200'
              }`}
            >
              {formatMoney(resumen.gananciaAcumuladaTotal)}
            </span>
            <span className="text-xs text-zinc-400">neto en ventas</span>
          </div>
        </div>
      </div>

      {/* Alta rápida de producto */}
      <form
        onSubmit={handleCreateProduct}
        className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="border-b border-[#1e293b] pb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Agregar producto al catálogo de Kiosco</span>
          </h3>
          <div className="flex items-center gap-2 text-xs font-mono">
            <DollarSign className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-zinc-400">Margen unitario estimado:</span>
            <span
              className={`font-bold ${
                nuevoMargenUnitario > 0
                  ? 'text-emerald-400'
                  : nuevoMargenUnitario < 0
                    ? 'text-rose-400'
                    : 'text-zinc-300'
              }`}
            >
              {formatMoney(nuevoMargenUnitario)}
              {nuevoMargenPct !== null ? ` (${nuevoMargenPct}%)` : ''}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-[11px] text-zinc-400 mb-1">Nombre del producto</label>
            <input
              type="text"
              value={nuevoNombre}
              onChange={(e) => setNuevoNombre(e.target.value)}
              placeholder="Ej: Agua Mineral 500ml"
              required
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] text-zinc-400 mb-1">Categoría</label>
            <select
              value={nuevaCategoria}
              onChange={(e) => setNuevaCategoria(e.target.value as CategoriaProducto)}
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {CATEGORIAS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] text-zinc-400 mb-1">Precio Costo ($)</label>
            <input
              type="number"
              min="0"
              step="any"
              value={nuevoPrecioCosto}
              onChange={(e) => setNuevoPrecioCosto(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] text-zinc-400 mb-1">Precio Venta ($)</label>
            <input
              type="number"
              min="0"
              step="any"
              value={nuevoPrecioVenta}
              onChange={(e) => setNuevoPrecioVenta(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block text-[11px] text-zinc-400 mb-1">Stock</label>
            <input
              type="number"
              min="0"
              value={nuevoStock}
              onChange={(e) => setNuevoStock(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isPending || !nuevoNombre.trim()}
              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar</span>
            </button>
          </div>
        </div>
      </form>

      {/* Tabla editable del catálogo */}
      <div className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-5">
        <div className="border-b border-[#1e293b] pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              <span>Catálogo de Kiosco y Rentabilidad ({productos.length})</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Edite precio de costo, precio de venta y stock disponible. La ganancia acumulada utiliza el costo registrado al momento de cada venta.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-800">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-[#080d1d] text-zinc-400 border-b border-[#1e293b] text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3">Producto</th>
                <th className="px-3 py-3 text-center">
                  <div>Cantidad</div>
                  <div className="text-[10px] font-normal normal-case text-zinc-500">Vendidos</div>
                </th>
                <th className="px-3 py-3">Precio Costo</th>
                <th className="px-3 py-3">Precio Venta</th>
                <th className="px-3 py-3">Stock</th>
                <th className="px-3 py-3">
                  <div>Ganancia</div>
                  <div className="text-[10px] font-normal normal-case text-zinc-500">
                    Unit. / Acumulada
                  </div>
                </th>
                <th className="px-3 py-3 text-center">Estado</th>
                <th className="px-3 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/60">
              {productos.map((prod) => {
                const margenUnitario = (Number(prod.precio) || 0) - (Number(prod.precio_costo) || 0);
                const margenPct = getMarginPercent(
                  Number(prod.precio) || 0,
                  Number(prod.precio_costo) || 0
                );

                return (
                  <tr
                    key={prod.id}
                    className={`hover:bg-slate-800/30 transition-colors ${
                      !prod.activo ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-3 py-3">
                      <div className="space-y-1.5 min-w-[200px]">
                        <input
                          type="text"
                          value={prod.nombre}
                          onChange={(e) => handleFieldChange(prod.id, 'nombre', e.target.value)}
                          className="w-full bg-[#080d1d] border border-[#1e293b] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-blue-500"
                        />
                        <select
                          value={prod.categoria}
                          onChange={(e) =>
                            handleFieldChange(
                              prod.id,
                              'categoria',
                              e.target.value as CategoriaProducto
                            )
                          }
                          className="w-full bg-[#080d1d] border border-[#1e293b]/80 rounded-lg px-2 py-1 text-[11px] text-zinc-400 focus:outline-none focus:border-blue-500"
                        >
                          {CATEGORIAS.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>

                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <span className="inline-flex items-center justify-center min-w-[36px] px-2 py-1 rounded-lg bg-[#080d1d] border border-[#1e293b] font-mono font-bold text-xs text-zinc-200">
                        {prod.cantidad_vendida}
                      </span>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span className="text-zinc-500 font-mono">$</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={prod.precio_costo}
                          onChange={(e) =>
                            handleFieldChange(
                              prod.id,
                              'precio_costo',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-24 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs font-mono text-zinc-200 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span className="text-zinc-500 font-mono">$</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={prod.precio}
                          onChange={(e) =>
                            handleFieldChange(
                              prod.id,
                              'precio',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-24 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <input
                        type="number"
                        min="0"
                        value={prod.stock}
                        onChange={(e) =>
                          handleFieldChange(
                            prod.id,
                            'stock',
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="w-20 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                      />
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="space-y-0.5 font-mono">
                        <div
                          className={`text-xs font-bold ${
                            margenUnitario > 0
                              ? 'text-emerald-400'
                              : margenUnitario < 0
                                ? 'text-rose-400'
                                : 'text-zinc-400'
                          }`}
                        >
                          {formatMoney(margenUnitario)}
                          {margenPct !== null && (
                            <span className="ml-1 text-[10px] font-semibold opacity-80">
                              ({margenPct}%)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Acum:{' '}
                          <span
                            className={
                              prod.ganancia_acumulada > 0
                                ? 'text-emerald-300 font-semibold'
                                : prod.ganancia_acumulada < 0
                                  ? 'text-rose-300 font-semibold'
                                  : 'text-zinc-400'
                            }
                          >
                            {formatMoney(prod.ganancia_acumulada)}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActivo(prod)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border cursor-pointer transition-colors ${
                          prod.activo
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                            : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:text-white'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{prod.activo ? 'ACTIVO' : 'PAUSADO'}</span>
                      </button>
                    </td>

                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSaveRow(prod)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-blue-600 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-[#080d1d] border-t border-[#1e293b] text-xs font-mono">
              <tr>
                <td className="px-3 py-3 font-bold text-white">
                  Totales ({resumen.activos} activos / {resumen.total})
                </td>
                <td className="px-3 py-3 text-center font-bold text-amber-300">
                  {resumen.totalVendidos}
                </td>
                <td className="px-3 py-3 text-zinc-400">
                  {formatMoney(resumen.stockValorCosto)}
                </td>
                <td className="px-3 py-3 font-bold text-white">
                  {formatMoney(resumen.stockValorVenta)}
                </td>
                <td className="px-3 py-3 font-bold text-zinc-200">
                  {resumen.totalStockUnidades}
                </td>
                <td
                  className={`px-3 py-3 font-bold ${
                    resumen.gananciaAcumuladaTotal > 0
                      ? 'text-emerald-400'
                      : resumen.gananciaAcumuladaTotal < 0
                        ? 'text-rose-400'
                        : 'text-zinc-200'
                  }`}
                >
                  {formatMoney(resumen.gananciaAcumuladaTotal)}
                </td>
                <td colSpan={2} className="px-3 py-3 text-right text-[11px] text-zinc-500">
                  Stock valorizado y ganancia neta en ventas
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
