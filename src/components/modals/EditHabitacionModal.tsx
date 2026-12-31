'use client';

import { useRef, useState, useTransition } from 'react';
import Image from 'next/image';
import type { EstadoHabitacion, HabitacionCardData } from '@/types';
import {
  deleteHabitacionAction,
  updateHabitacionAction,
  uploadHabitacionFotoAction,
  type CategoriaHabitacionOption,
} from '@/actions/rack';
import { getDefaultRoomPhotos } from '@/lib/rooms/roomPhotos';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertCircle,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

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
  const [nombre, setNombre] = useState(room.nombre ?? '');
  const [categoriaId, setCategoriaId] = useState(room.categoria.id);
  const [estado, setEstado] = useState<EstadoHabitacion>(room.estado_actual);
  const [fotos, setFotos] = useState<string[]>(room.fotos ?? []);
  const [isUploading, setIsUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const hasActiveStay = Boolean(room.estadia_activa);
  const defaultPhotoUrl = getDefaultRoomPhotos(numero || room.numero)[0];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('roomId', room.id);
      formData.append('file', file);

      const res = await uploadHabitacionFotoAction(formData);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      if (res.url) {
        setFotos((prev) => [...prev, res.url!]);
      }
    } catch {
      setErrorMsg('No se pudo subir la imagen. Intente nuevamente.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSetAsCover = (index: number) => {
    if (index <= 0 || index >= fotos.length) return;
    setFotos((prev) => {
      const selected = prev[index];
      return [selected, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleRemovePhoto = (index: number) => {
    setFotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRestoreDefault = () => {
    setFotos([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      const res = await updateHabitacionAction({
        id: room.id,
        numero,
        nombre: nombre.trim() || null,
        fotos,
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
          nombre: res.habitacion.nombre ?? null,
          fotos: res.habitacion.fotos ?? [],
          estado_actual: res.habitacion.estado_actual,
          updated_at: res.habitacion.updated_at ?? room.updated_at,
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
        className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-2xl bg-card border border-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">
              Nombre de la habitación{' '}
              <span className="text-muted-foreground font-normal">(opcional)</span>
            </label>
            <Input
              type="text"
              maxLength={80}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Suite Kamasutra, Temática Árabe..."
              className="h-9 bg-background text-xs"
            />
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

          {/* Room Photos Section */}
          <div className="space-y-2.5 pt-2 border-t border-border">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-foreground">
                Fotos de la habitación
              </label>
              <div className="flex items-center gap-1.5">
                {fotos.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isPending || isUploading}
                    onClick={handleRestoreDefault}
                    className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restaurar foto predeterminada</span>
                  </Button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isPending || isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 px-2.5 text-[11px] font-semibold gap-1.5 cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Subiendo...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3 h-3" />
                      <span>Subir foto</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {fotos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {fotos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative group rounded-xl overflow-hidden border border-border bg-muted aspect-[4/3]"
                  >
                    <Image
                      src={url}
                      alt={`Foto ${idx + 1} habitación ${room.numero}`}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                    {idx === 0 ? (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground text-[10px] font-semibold shadow-sm">
                        Portada
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetAsCover(idx)}
                        title="Establecer como portada"
                        className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 hover:bg-black/85 text-white text-[10px] font-medium backdrop-blur-sm cursor-pointer"
                      >
                        <Star className="w-2.5 h-2.5" />
                        <span>Portada</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      title="Quitar foto"
                      aria-label={`Quitar foto ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/70 hover:bg-rose-600 text-white backdrop-blur-sm cursor-pointer transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/50 border border-border">
                <div className="relative w-20 h-14 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                  <Image
                    src={defaultPhotoUrl}
                    alt={`Foto predeterminada habitación ${room.numero}`}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">Foto predeterminada</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Suba una o más imágenes (JPG, PNG o WebP, máx. 5 MB) para personalizar la
                    galería.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isPending || isUploading}
                  onClick={handleDelete}
                  className="text-xs font-semibold cursor-pointer"
                >
                  Confirmar baja
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isPending || isUploading}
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
                disabled={isPending || isUploading || hasActiveStay}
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
                disabled={isPending || isUploading}
                onClick={onClose}
                className="text-xs cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending || isUploading || !numero.trim()}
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
