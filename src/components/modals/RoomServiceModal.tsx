'use client';

import { useState, useEffect, useTransition, useMemo } from 'react';
import type { HabitacionCardData, Producto, CategoriaProducto, ConsumoDetallado } from '@/types';
import {
  getProductosAction,
  getConsumosEstadiaAction,
  cargarComandaAction,
  anularConsumoAction,
} from '@/actions/bar';
import {
  Coffee,
  Minus,
  Plus,
  Receipt,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

interface RoomServiceModalProps {
  room: HabitacionCardData;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (totalConsumosActualizado: number) => void;
}

interface CartItem {
  producto: Producto;
  cantidad: number;
}

const CATEGORIAS: Array<{ key: string; label: string }> = [
  { key: 'TODAS', label: 'Todas' },
  { key: 'BEBIDA', label: 'Bebidas' },
  { key: 'KIOSCO', label: 'Kiosco' },
  { key: 'SEX_SHOP', label: 'Sex Shop' },
  { key: 'AMENITY', label: 'Amenities' },
  { key: 'COCINA', label: 'Cocina' },
];

export function RoomServiceModal({ room, isOpen, onClose, onSuccess }: RoomServiceModalProps) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [consumosPrevios, setConsumosPrevios] = useState<ConsumoDetallado[]>([]);
  const [activeTab, setActiveTab] = useState<'NUEVO_PEDIDO' | 'HISTORIAL'>('NUEVO_PEDIDO');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('TODAS');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Modal para anulación con motivo
  const [anulandoConsumo, setAnulandoConsumo] = useState<ConsumoDetallado | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState<string>('');

  const estadiaId = room.estadia_activa?.id ?? null;

  useEffect(() => {
    if (!isOpen) return;

    getProductosAction().then(setProductos);

    if (estadiaId) {
      getConsumosEstadiaAction(estadiaId).then(setConsumosPrevios);
    } else {
      setConsumosPrevios([]);
    }
  }, [isOpen, estadiaId]);

  // Productos filtrados
  const filteredProducts = useMemo(() => {
    return productos.filter((p) => {
      if (categoriaFiltro !== 'TODAS' && p.categoria !== categoriaFiltro) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return p.nombre.toLowerCase().includes(q) || p.categoria.toLowerCase().includes(q);
      }
      return true;
    });
  }, [productos, categoriaFiltro, searchQuery]);

  // Manejo del carrito
  const addToCart = (prod: Producto) => {
    const existing = cart.find((item) => item.producto.id === prod.id);
    if (existing && existing.cantidad >= prod.stock) {
      setError(`No hay más stock disponible para ${prod.nombre}.`);
      return;
    }

    setError(null);
    setCart((prev) => {
      const current = prev.find((item) => item.producto.id === prod.id);
      if (current) {
        if (current.cantidad >= prod.stock) return prev;
        return prev.map((item) =>
          item.producto.id === prod.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { producto: prod, cantidad: 1 }];
    });
  };

  const updateQuantity = (prodId: string, delta: number) => {
    const target = cart.find((item) => item.producto.id === prodId);
    if (target && target.cantidad + delta > target.producto.stock) {
      setError(`Stock máximo alcanzado para ${target.producto.nombre}.`);
      return;
    }

    setError(null);
    setCart((prev) =>
      prev
        .map((item) =>
          item.producto.id === prodId ? { ...item, cantidad: item.cantidad + delta } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const removeFromCart = (prodId: string) => {
    setCart((prev) => prev.filter((item) => item.producto.id !== prodId));
  };

  const totalCarrito = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.producto.precio * item.cantidad, 0);
  }, [cart]);

  const totalHistorico = useMemo(() => {
    return consumosPrevios.reduce((sum, item) => sum + item.subtotal, 0);
  }, [consumosPrevios]);

  // Enviar comanda
  const handleConfirmarPedido = () => {
    if (cart.length === 0) return;
    if (!estadiaId) {
      setError('Esta habitación no tiene una estadía activa válida para imputar consumos.');
      return;
    }

    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await cargarComandaAction({
        estadiaId,
        habitacionId: room.id,
        items: cart.map((item) => ({
          productoId: item.producto.id,
          cantidad: item.cantidad,
        })),
      });

      if (res.error) {
        setError(res.error);
      } else {
        setCart([]);
        setSuccessMsg(
          `Comanda de $${(res.totalCargado || totalCarrito).toLocaleString()} imputada con éxito.`
        );
        const [updatedConsumos, updatedProductos] = await Promise.all([
          getConsumosEstadiaAction(estadiaId),
          getProductosAction(),
        ]);
        setConsumosPrevios(updatedConsumos);
        setProductos(updatedProductos);
        const nuevoTotal = updatedConsumos.reduce((sum, item) => sum + item.subtotal, 0);
        onSuccess?.(nuevoTotal);
      }
    });
  };

  // Anulación auditada
  const handleConfirmarAnulacion = () => {
    if (!anulandoConsumo || !motivoAnulacion.trim() || !estadiaId) return;

    startTransition(async () => {
      const res = await anularConsumoAction({
        consumoId: anulandoConsumo.id,
        estadiaId,
        productoId: anulandoConsumo.producto_id,
        cantidad: anulandoConsumo.cantidad,
        subtotal: anulandoConsumo.subtotal,
        motivo: motivoAnulacion,
      });

      if (res.error) {
        setError(res.error);
      } else {
        setAnulandoConsumo(null);
        setMotivoAnulacion('');
        const [updatedConsumos, updatedProductos] = await Promise.all([
          getConsumosEstadiaAction(estadiaId),
          getProductosAction(),
        ]);
        setConsumosPrevios(updatedConsumos);
        setProductos(updatedProductos);
        setSuccessMsg('Consumo anulado y stock restituido.');
        const nuevoTotal = updatedConsumos.reduce((sum, item) => sum + item.subtotal, 0);
        onSuccess?.(nuevoTotal);
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-card text-card-foreground border border-border rounded-xl shadow-2xl max-w-4xl w-full h-[92dvh] max-h-[700px] flex flex-col overflow-hidden animate-in fade-in-50 zoom-in-95">
        {/* Modal Top Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-border bg-muted/40 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 order-1">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-base font-bold font-mono text-card-foreground uppercase tracking-tight">
                  Bar & Room Service: Habitación {room.numero}
                </h2>
                <Badge
                  variant="secondary"
                  className="px-2 py-0.5 h-auto rounded text-[10px] font-mono border border-border shrink-0"
                >
                  {room.categoria.nombre}
                </Badge>
              </div>
              <p className="text-xs font-mono text-muted-foreground">
                Imputación directa a estadía • Total consumido:{' '}
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  ${totalHistorico.toLocaleString()}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto order-3 sm:order-2">
            {/* View Switcher */}
            <div className="flex flex-1 sm:flex-none rounded-lg bg-muted border border-border p-0.5 font-mono text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('NUEVO_PEDIDO')}
                className={`flex-1 sm:flex-none px-3 py-1 rounded-md transition-colors cursor-pointer ${
                  activeTab === 'NUEVO_PEDIDO'
                    ? 'bg-card text-foreground shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Catálogo ({filteredProducts.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('HISTORIAL')}
                className={`flex-1 sm:flex-none px-3 py-1 rounded-md transition-colors cursor-pointer ${
                  activeTab === 'HISTORIAL'
                    ? 'bg-card text-foreground shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Cargados ({consumosPrevios.length})
              </button>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0 order-2 sm:order-3"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Feedback banners */}
        {!estadiaId && (
          <div className="mx-5 mt-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2 font-mono">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Esta habitación no tiene una estadía activa válida para imputar consumos.</span>
          </div>
        )}

        {error && (
          <div className="mx-5 mt-3 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2 font-mono">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mx-5 mt-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2 font-mono">
            <Sparkles className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Main Content Area */}
        {activeTab === 'NUEVO_PEDIDO' ? (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* Left Column: Product Catalog Grid */}
            <div className="flex-1 min-h-0 flex flex-col border-b md:border-b-0 md:border-r border-border overflow-hidden p-4">
              {/* Filter controls */}
              <div className="space-y-3 mb-3 shrink-0">
                {/* Search input */}
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar producto por nombre o categoría..."
                    className="w-full bg-background pl-9 pr-3 h-9 text-xs md:text-xs font-mono"
                  />
                </div>

                {/* Categories Tabs */}
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {CATEGORIAS.map((cat) => (
                    <button
                      type="button"
                      key={cat.key}
                      onClick={() => setCategoriaFiltro(cat.key)}
                      className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                        categoriaFiltro === cat.key
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300 font-bold'
                          : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Products Tiles Grid */}
              {filteredProducts.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 font-mono text-xs text-muted-foreground gap-2">
                  <ShoppingBag className="w-8 h-8 text-muted-foreground/50" />
                  <p>No hay productos disponibles para el filtro seleccionado.</p>
                  {(categoriaFiltro !== 'TODAS' || searchQuery.trim()) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setCategoriaFiltro('TODAS');
                        setSearchQuery('');
                      }}
                      className="mt-1 font-mono text-[11px] cursor-pointer"
                    >
                      Limpiar filtros
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start auto-rows-max">
                  {filteredProducts.map((prod) => (
                    <button
                      type="button"
                      key={prod.id}
                      onClick={() => addToCart(prod)}
                      disabled={prod.stock <= 0}
                      className={`group p-3 rounded-lg border text-left flex flex-col justify-between transition-all select-none cursor-pointer ${
                        prod.stock > 0
                          ? 'bg-card border-border hover:border-amber-500/50 hover:bg-accent/50 active:scale-[0.98]'
                          : 'bg-muted/40 border-border opacity-40 cursor-not-allowed'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground mb-1">
                          <span className="uppercase">{prod.categoria}</span>
                          <span
                            className={
                              prod.stock <= 5
                                ? 'text-destructive font-bold'
                                : 'text-muted-foreground'
                            }
                          >
                            Stock: {prod.stock}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-card-foreground leading-snug line-clamp-2">
                          {prod.nombre}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
                          ${prod.precio.toLocaleString()}
                        </span>
                        <span className="p-1 rounded bg-muted text-foreground group-hover:bg-amber-500 group-hover:text-zinc-950 transition-colors">
                          <Plus className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Order Cart Panel */}
            <div className="w-full md:w-80 bg-muted/30 flex flex-col p-4 shrink-0 max-h-[42%] md:max-h-none overflow-y-auto md:overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-border font-mono text-xs text-foreground font-bold uppercase tracking-wider">
                <span>Comanda Actual</span>
                <span className="text-amber-600 dark:text-amber-400">{cart.length} item(s)</span>
              </div>

              {/* Cart items list */}
              <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-4">
                    <Coffee className="w-8 h-8 text-muted-foreground/60 mb-2" />
                    <p className="text-xs font-mono text-muted-foreground">
                      Seleccione productos del catálogo para agregar a la comanda.
                    </p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.producto.id}
                      className="p-2.5 rounded-lg bg-card border border-border flex items-center justify-between gap-2 text-xs font-mono"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-card-foreground truncate">
                          {item.producto.nombre}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          ${item.producto.precio.toLocaleString()} c/u
                        </p>
                      </div>

                      {/* Quantity controls */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          onClick={() => updateQuantity(item.producto.id, -1)}
                          className="cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-5 text-center font-bold text-foreground">
                          {item.cantidad}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          onClick={() => updateQuantity(item.producto.id, 1)}
                          className="cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => removeFromCart(item.producto.id)}
                          className="text-muted-foreground hover:text-destructive ml-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Cart Footer Summary & Submit */}
              <div className="pt-3 border-t border-border space-y-3 font-mono">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground uppercase">Subtotal Comanda:</span>
                  <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    ${totalCarrito.toLocaleString()}
                  </span>
                </div>

                <Button
                  type="button"
                  onClick={handleConfirmarPedido}
                  disabled={cart.length === 0 || isPending || !estadiaId}
                  className="w-full h-10 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs tracking-wider cursor-pointer gap-2 shadow-sm"
                >
                  {isPending ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                      <span>Imputando comanda...</span>
                    </>
                  ) : (
                    <>
                      <Receipt className="w-4 h-4" />
                      <span>Cargar a Habitación {room.numero}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* View 2: Historial de Consumos Ya Imputados */
          <div className="flex-1 p-5 overflow-y-auto space-y-3 font-mono">
            <div className="flex justify-between items-center text-xs text-muted-foreground pb-2 border-b border-border">
              <span>Listado de productos ya consumidos en la estadía activa</span>
              <span className="font-bold text-foreground">
                Total Acumulado: ${totalHistorico.toLocaleString()}
              </span>
            </div>

            {consumosPrevios.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-xs">
                No hay consumos previos registrados en esta estadía.
              </div>
            ) : (
              <div className="space-y-2">
                {consumosPrevios.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{item.nombre_producto}</span>
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0 h-4 rounded uppercase"
                        >
                          {item.categoria}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {item.cantidad} unidad(es) x ${item.precio_unitario.toLocaleString()} ={' '}
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          ${item.subtotal.toLocaleString()}
                        </span>
                        <span className="text-muted-foreground/70 ml-2">
                          {new Date(item.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      onClick={() => setAnulandoConsumo(item)}
                      className="border border-destructive/30 text-[11px] cursor-pointer gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Anular</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Diálogo Modal de Anulación Auditada [BAR-02] */}
        {anulandoConsumo && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-card text-card-foreground border border-destructive/40 rounded-xl p-5 max-w-sm w-full font-mono text-xs space-y-4 shadow-2xl">
              <div className="flex items-center gap-2 text-destructive font-bold">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span>Protocolo de Anulación Auditada [BAR-02]</span>
              </div>
              <p className="text-muted-foreground">
                Está por anular:{' '}
                <span className="font-bold text-foreground">{anulandoConsumo.nombre_producto}</span>{' '}
                (${anulandoConsumo.subtotal.toLocaleString()}).
              </p>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                  Motivo obligatorio de anulación *
                </label>
                <textarea
                  value={motivoAnulacion}
                  onChange={(e) => setMotivoAnulacion(e.target.value)}
                  placeholder="Ej: Producto devuelto intacto al pasamanos / Error de tipeo"
                  rows={2}
                  className="w-full bg-background border border-input rounded-lg p-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-destructive/40 focus:border-destructive resize-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAnulandoConsumo(null);
                    setMotivoAnulacion('');
                  }}
                  className="flex-1 h-9 text-xs font-mono cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmarAnulacion}
                  disabled={motivoAnulacion.trim().length < 5 || isPending}
                  className="flex-1 h-9 bg-destructive hover:bg-destructive/90 text-white text-xs font-mono font-bold cursor-pointer"
                >
                  Confirmar Anulación
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
