'use client';

import { useState, useTransition } from 'react';
import type { EstadoHabitacion, HabitacionCardData } from '@/types';
import {
  deleteHabitacionAction,
  updateHabitacionAction,
  type CategoriaHabitacionOption,
} from '@/actions/rack';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, Pencil, Save, Trash2, X } from 'lucide-react';

interface EditHabitacionModalProps {
  room: HabitacionCardData;
  categorias: CategoriaHabitacionOption[];
  isOpen: boolean;
  onClose: () => void;
  onUpdated: (updated: HabitacionCardData) => void;
  onDeleted: (roomId: string) => void;
}

const ESTADOS_EDITABLES: Array<{ value: EstadoHabitacion; label: string }> = [
  { value: 'LIBRE', label: 'Disponible (Libre)' },
  { value: 'LIMPIEZA', label: 'Limpieza / Ventilación' },
  { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
  { value: 'BLOQUEADA', label: 'Bloqueada / Fuera de servicio' },
  { value: 'OCUPADA', label: 'Ocupada' },
  { value: 'POR_VENCER', label: 'Por vencer' },
  { value: 'EN_COBRO', label: 'En cobro' },
];

export function EditHabitacionModal({
  room,
  categorias,
  isOpen,
  onClose,
  onUpdated,
  onDeleted,
}: EditHabitacionModalProps) {
  const [numero, setNumero] = useState(room.numero);
  const [categoriaId, setCategoriaId] = useState(room.categoria.id);
  const [estado, setEstado] = useState<EstadoHabitacion>(room.estado_actual);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const hasActiveStay = Boolean(room.estadia_activa);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      const res = await updateHabitacionAction({
        id: room.id,
        numero,
        categoria_id: categoriaId,
        estado,
      });

      if (res.error) {
        setErrorMsg(res.error);
        return;
      }

      if (res.habitacion) {
        onUpdated({
          ...room,
          numero: res.habitacion.numero,
          estado_actual: res.habitacion.estado_actual,
          categoria: res.habitacion.categoria,
        });
      }
      onClose();
    });
  };

  const handleDelete = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteHabitacionAction(room.id);
      if (res.error) {
        setErrorMsg(res.error);
        setConfirmDelete(false);
        return;
      }
      onDeleted(room.id);
      onClose();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-card border border-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-card-foreground">
              Editar Habitación {room.numero}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">
              Número / Identificador
            </label>
            <Input
              type="text"
              required
              maxLength={16}
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              className="h-9 bg-background text-sm font-mono font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">Categoría</label>
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              {categorias.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">Estado operativo</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoHabitacion)}
              disabled={hasActiveStay}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
            >
              {ESTADOS_EDITABLES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {hasActiveStay && (
              <p className="text-[11px] text-muted-foreground">
                El estado no puede modificarse mientras haya una estadía activa.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isPending}
                  onClick={handleDelete}
                  className="text-xs font-semibold cursor-pointer"
                >
                  Confirmar baja
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs cursor-pointer"
                >
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending || hasActiveStay}
                onClick={() => setConfirmDelete(true)}
                title={
                  hasActiveStay
                    ? 'No se puede eliminar una habitación con estadía activa'
                    : 'Eliminar habitación'
                }
                className="gap-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 border-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </Button>
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={onClose}
                className="text-xs cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending || !numero.trim()}
                className="gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar cambios</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
