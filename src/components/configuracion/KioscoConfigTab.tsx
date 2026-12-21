'use client';

import React, { useState, useTransition } from 'react';
import type { Producto, CategoriaProducto } from '@/types';
import { upsertProductoAction, toggleProductoActivoAction } from '@/actions/bar';
import {
  ShoppingBag,
  Plus,
  Save,
  CheckCircle2,
  AlertCircle,
  Power,
} from 'lucide-react';

interface KioscoConfigTabProps {
  initialProductos: Producto[];
}

const CATEGORIAS: Array<{ value: CategoriaProducto; label: string }> = [
  { value: 'BEBIDA', label: 'Bebidas' },
  { value: 'KIOSCO', label: 'Kiosco' },
  { value: 'COCINA', label: 'Cocina / Comidas' },
  { value: 'SEX_SHOP', label: 'Sex Shop / Preservativos' },
  { value: 'AMENITY', label: 'Amenities' },
];

export function KioscoConfigTab({ initialProductos }: KioscoConfigTabProps) {
  const [productos, setProductos] = useState<Producto[]>(initialProductos);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState<CategoriaProducto>('BEBIDA');
  const [nuevoPrecio, setNuevoPrecio] = useState<number>(1500);
  const [nuevoStock, setNuevoStock] = useState<number>(20);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const handleFieldChange = (
    id: string,
    field: 'nombre' | 'categoria' | 'precio' | 'stock_actual',
    value: string | number
  ) => {
    setProductos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleSaveRow = (prod: Producto) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertProductoAction({
        id: prod.id,
        nombre: prod.nombre,
        categoria: prod.categoria,
        precio: prod.precio,
        stock_actual: prod.stock_actual,
        activo: prod.activo,
      });

      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: `Producto "${prod.nombre}" actualizado correctamente.`,
        });
      }
    });
  };

  const handleToggleActivo = (prod: Producto) => {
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
        precio: nuevoPrecio,
        stock_actual: nuevoStock,
        activo: true,
      });

      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else if (res.producto) {
        setProductos((prev) => [...prev, res.producto!]);
        setNuevoNombre('');
        setNuevoPrecio(1500);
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

      {/* Alta rápida de producto */}
      <form
        onSubmit={handleCreateProduct}
        className="bg-[#0b1329] border border-[#1e293b] rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="border-b border-[#1e293b] pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Agregar producto al catálogo de Kiosco</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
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

          <div className="sm:col-span-3">
            <label className="block text-[11px] text-zinc-400 mb-1">Categoría</label>
            <select
              value={nuevaCategoria}
              onChange={(e) => setNuevaCategoria(e.target.value as CategoriaProducto)}
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {CATEGORIAS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] text-zinc-400 mb-1">Precio ($)</label>
            <input
              type="number"
              min="0"
              step="100"
              value={nuevoPrecio}
              onChange={(e) => setNuevoPrecio(Number(e.target.value) || 0)}
              className="w-full bg-[#080d1d] border border-[#1e293b] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block text-[11px] text-zinc-400 mb-1">Stock</label>
            <input
              type="number"
              min="0"
              value={nuevoStock}
              onChange={(e) => setNuevoStock(Number(e.target.value) || 0)}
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
              <span>Catálogo de Kiosco y Consumos ({productos.length})</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Edite precios, stock disponible o pause productos temporalmente sin afectar el historial de estadías.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-800">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-[#080d1d] text-zinc-400 border-b border-[#1e293b] text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3">Producto</th>
                <th className="px-3 py-3">Categoría</th>
                <th className="px-3 py-3">Precio</th>
                <th className="px-3 py-3">Stock</th>
                <th className="px-3 py-3 text-center">Estado</th>
                <th className="px-3 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/60">
              {productos.map((prod) => (
                <tr
                  key={prod.id}
                  className={`hover:bg-slate-800/30 transition-colors ${
                    !prod.activo ? 'opacity-60' : ''
                  }`}
                >
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={prod.nombre}
                      onChange={(e) => handleFieldChange(prod.id, 'nombre', e.target.value)}
                      className="w-full min-w-[180px] bg-[#080d1d] border border-[#1e293b] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-blue-500"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={prod.categoria}
                      onChange={(e) =>
                        handleFieldChange(prod.id, 'categoria', e.target.value as CategoriaProducto)
                      }
                      className="bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-blue-500"
                    >
                      {CATEGORIAS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="text-zinc-500 font-mono">$</span>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={prod.precio}
                        onChange={(e) =>
                          handleFieldChange(prod.id, 'precio', Number(e.target.value) || 0)
                        }
                        className="w-24 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <input
                      type="number"
                      min="0"
                      value={prod.stock_actual}
                      onChange={(e) =>
                        handleFieldChange(prod.id, 'stock_actual', Number(e.target.value) || 0)
                      }
                      className="w-20 bg-[#080d1d] border border-[#1e293b] rounded-lg px-2 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                    />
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
