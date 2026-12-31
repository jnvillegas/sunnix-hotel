'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import type { ProductoKioskoResumen, CategoriaProducto } from '@/types';
import { upsertProductoAction, toggleProductoActivoAction, deleteProductoAction } from '@/actions/bar';
import {
  ShoppingBag,
  Plus,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Power,
  TrendingUp,
  Package,
  Layers,
  DollarSign,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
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

  const handleDeleteRow = (prod: ProductoKioskoResumen) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteProductoAction(prod.id);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setProductos((prev) => prev.filter((p) => p.id !== prod.id));
        setConfirmDeleteId(null);
        setFeedback({
          type: 'success',
          text: `Producto "${prod.nombre}" eliminado del catálogo.`,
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
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-400'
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
        <Card className="p-4 gap-0 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
            <span>Productos Activos</span>
            <Package className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-mono font-bold text-foreground">{resumen.activos}</span>
            <span className="text-xs text-muted-foreground font-mono">
              de {resumen.total} en catálogo
            </span>
          </div>
        </Card>

        <Card className="p-4 gap-0 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
            <span>Unidades Vendidas</span>
            <ShoppingBag className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-mono font-bold text-foreground">
              {resumen.totalVendidos}
            </span>
            <span className="text-xs text-muted-foreground">en consumos registrados</span>
          </div>
        </Card>

        <Card className="p-4 gap-0 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
            <span>Stock Valorizado</span>
            <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 space-y-0.5">
            <div className="text-sm font-mono font-bold text-foreground">
              Venta: {formatMoney(resumen.stockValorVenta)}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground">
              Costo: {formatMoney(resumen.stockValorCosto)} ({resumen.totalStockUnidades} u.)
            </div>
          </div>
        </Card>

        <Card className="p-4 gap-0 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
            <span>Ganancia Acumulada</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-xl font-mono font-bold ${
                resumen.gananciaAcumuladaTotal > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : resumen.gananciaAcumuladaTotal < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-foreground'
              }`}
            >
              {formatMoney(resumen.gananciaAcumuladaTotal)}
            </span>
            <span className="text-xs text-muted-foreground">neto en ventas</span>
          </div>
        </Card>
      </div>

      {/* Alta rápida de producto */}
      <Card className="p-5 gap-0 shadow-sm">
        <form onSubmit={handleCreateProduct} className="space-y-4">
          <div className="border-b border-border pb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Agregar producto al catálogo de Kiosco</span>
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono">
              <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">Margen unitario estimado:</span>
              <span
                className={`font-bold ${
                  nuevoMargenUnitario > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : nuevoMargenUnitario < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-foreground'
                }`}
              >
                {formatMoney(nuevoMargenUnitario)}
                {nuevoMargenPct !== null ? ` (${nuevoMargenPct}%)` : ''}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-3">
              <label className="block text-[11px] text-muted-foreground mb-1">
                Nombre del producto
              </label>
              <Input
                type="text"
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                placeholder="Ej: Agua Mineral 500ml"
                required
                className="h-9 bg-background px-3 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-muted-foreground mb-1">Categoría</label>
              <select
                value={nuevaCategoria}
                onChange={(e) => setNuevaCategoria(e.target.value as CategoriaProducto)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                {CATEGORIAS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-muted-foreground mb-1">
                Precio Costo ($)
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={nuevoPrecioCosto}
                onChange={(e) => setNuevoPrecioCosto(Math.max(0, Number(e.target.value) || 0))}
                className="h-9 bg-background px-3 text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-muted-foreground mb-1">
                Precio Venta ($)
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={nuevoPrecioVenta}
                onChange={(e) => setNuevoPrecioVenta(Math.max(0, Number(e.target.value) || 0))}
                className="h-9 bg-background px-3 text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="block text-[11px] text-muted-foreground mb-1">Stock</label>
              <Input
                type="number"
                min="0"
                value={nuevoStock}
                onChange={(e) => setNuevoStock(Math.max(0, Number(e.target.value) || 0))}
                className="h-9 bg-background px-2.5 text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={isPending || !nuevoNombre.trim()}
                className="w-full h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar</span>
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Tabla editable del catálogo */}
      <Card className="p-6 gap-0 shadow-sm space-y-5">
        <div className="border-b border-border pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <span>Catálogo de Kiosco y Rentabilidad ({productos.length})</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Edite precio de costo, precio de venta y stock disponible. La ganancia acumulada utiliza el costo registrado al momento de cada venta.
            </p>
          </div>
        </div>

        <Table className="text-left text-xs">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50 border-border text-[11px] font-semibold uppercase tracking-wider">
              <TableHead className="px-2 py-3 text-muted-foreground min-w-[230px]">Producto</TableHead>
              <TableHead className="px-2 py-3 text-center text-muted-foreground">
                <div>Cantidad</div>
                <div className="text-[10px] font-normal normal-case text-muted-foreground/80">
                  Vendidos
                </div>
              </TableHead>
              <TableHead className="px-2 py-3 text-muted-foreground">Precio Costo</TableHead>
              <TableHead className="px-2 py-3 text-muted-foreground">Precio Venta</TableHead>
              <TableHead className="px-2 py-3 text-muted-foreground">Stock</TableHead>
              <TableHead className="px-2 py-3 text-muted-foreground">
                <div>Ganancia</div>
                <div className="text-[10px] font-normal normal-case text-muted-foreground/80">
                  Unit. / Acumulada
                </div>
              </TableHead>
              <TableHead className="px-2 py-3 text-center text-muted-foreground">Estado</TableHead>
              <TableHead className="px-2 py-3 text-right text-muted-foreground">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productos.map((prod) => {
              const margenUnitario = (Number(prod.precio) || 0) - (Number(prod.precio_costo) || 0);
              const margenPct = getMarginPercent(
                Number(prod.precio) || 0,
                Number(prod.precio_costo) || 0
              );

              return (
                <TableRow
                  key={prod.id}
                  className={`border-border transition-colors ${!prod.activo ? 'opacity-60' : ''}`}
                >
                  <TableCell className="px-2 py-2.5 min-w-[230px] whitespace-normal">
                    <div className="flex flex-col gap-1.5">
                      <Input
                        type="text"
                        value={prod.nombre}
                        onChange={(e) => handleFieldChange(prod.id, 'nombre', e.target.value)}
                        className="block w-full h-8 bg-background px-2.5 text-xs font-semibold"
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
                        className="block h-7 w-full rounded-lg border border-input bg-background px-2 text-[11px] text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-input/30"
                      >
                        {CATEGORIAS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </TableCell>

                  <TableCell className="px-2 py-2.5 text-center whitespace-nowrap">
                    <span className="inline-flex items-center justify-center min-w-[36px] px-2 py-1 rounded-lg bg-muted border border-border font-mono font-bold text-xs text-foreground">
                      {prod.cantidad_vendida}
                    </span>
                  </TableCell>

                  <TableCell className="px-2 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground font-mono">$</span>
                      <Input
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
                        className="w-20 h-8 bg-background px-2 text-xs font-mono"
                      />
                    </div>
                  </TableCell>

                  <TableCell className="px-2 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground font-mono">$</span>
                      <Input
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
                        className="w-20 h-8 bg-background px-2 text-xs font-mono font-bold"
                      />
                    </div>
                  </TableCell>

                  <TableCell className="px-2 py-2.5 whitespace-nowrap">
                    <Input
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
                      className="w-16 h-8 bg-background px-2 text-xs font-mono"
                    />
                  </TableCell>

                  <TableCell className="px-2 py-2.5 whitespace-nowrap">
                    <div className="space-y-0.5 font-mono">
                      <div
                        className={`text-xs font-bold ${
                          margenUnitario > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : margenUnitario < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {formatMoney(margenUnitario)}
                        {margenPct !== null && (
                          <span className="ml-1 text-[10px] font-semibold opacity-80">
                            ({margenPct}%)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Acum:{' '}
                        <span
                          className={
                            prod.ganancia_acumulada > 0
                              ? 'text-emerald-600 dark:text-emerald-300 font-semibold'
                              : prod.ganancia_acumulada < 0
                                ? 'text-rose-600 dark:text-rose-300 font-semibold'
                                : 'text-muted-foreground'
                          }
                        >
                          {formatMoney(prod.ganancia_acumulada)}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-2 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleActivo(prod)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-mono font-bold border cursor-pointer transition-colors ${
                        prod.activo
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                          : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{prod.activo ? 'ACTIVO' : 'PAUSADO'}</span>
                    </button>
                  </TableCell>

                  <TableCell className="px-2 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleSaveRow(prod)}
                        className="gap-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar</span>
                      </Button>

                      {confirmDeleteId === prod.id ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={isPending}
                            onClick={() => handleDeleteRow(prod)}
                            className="text-xs font-semibold cursor-pointer px-2"
                          >
                            Confirmar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs cursor-pointer px-2"
                          >
                            No
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => setConfirmDeleteId(prod.id)}
                          aria-label={`Eliminar ${prod.nombre}`}
                          title="Eliminar producto"
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 border-rose-500/30 cursor-pointer px-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter className="bg-muted/50 border-t border-border text-xs font-mono">
            <TableRow className="hover:bg-transparent">
              <TableCell className="px-2 py-3 font-bold text-foreground">
                Totales ({resumen.activos} activos / {resumen.total})
              </TableCell>
              <TableCell className="px-2 py-3 text-center font-bold text-amber-600 dark:text-amber-300">
                {resumen.totalVendidos}
              </TableCell>
              <TableCell className="px-2 py-3 text-muted-foreground">
                {formatMoney(resumen.stockValorCosto)}
              </TableCell>
              <TableCell className="px-2 py-3 font-bold text-foreground">
                {formatMoney(resumen.stockValorVenta)}
              </TableCell>
              <TableCell className="px-2 py-3 font-bold text-foreground">
                {resumen.totalStockUnidades}
              </TableCell>
              <TableCell
                className={`px-2 py-3 font-bold ${
                  resumen.gananciaAcumuladaTotal > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : resumen.gananciaAcumuladaTotal < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-foreground'
                }`}
              >
                {formatMoney(resumen.gananciaAcumuladaTotal)}
              </TableCell>
              <TableCell colSpan={2} className="px-2 py-3 text-right text-[11px] text-muted-foreground">
                Stock valorizado y ganancia neta en ventas
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
    </div>
  );
}
