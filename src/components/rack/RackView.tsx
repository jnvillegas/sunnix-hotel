'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { HabitacionCardData, HotelConfiguracionData } from '@/types';
import type { CategoriaHabitacionOption } from '@/actions/rack';
import { WORK_SHIFTS, formatShiftOptionLabel } from '@/lib/shifts/workShifts';
import { useRackRealtime } from '@/hooks/useRackRealtime';
import { finalizarLimpiezaAction } from '@/actions/limpieza';
import { HabitacionesKPICards } from './HabitacionesKPICards';
import { RoomPhotoCard } from './RoomPhotoCard';
import { RoomListTable } from './RoomListTable';
import { RoomDetailDrawer } from './RoomDetailDrawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

const CheckInModal = dynamic(
  () => import('@/components/modals/CheckInModal').then((m) => m.CheckInModal),
  { ssr: false }
);
const CheckOutModal = dynamic(
  () => import('@/components/modals/CheckOutModal').then((m) => m.CheckOutModal),
  { ssr: false }
);
const RoomServiceModal = dynamic(
  () => import('@/components/modals/RoomServiceModal').then((m) => m.RoomServiceModal),
  { ssr: false }
);
const EditHabitacionModal = dynamic(
  () => import('@/components/modals/EditHabitacionModal').then((m) => m.EditHabitacionModal),
  { ssr: false }
);
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  X,
  AlertCircle,
} from 'lucide-react';

interface RackViewProps {
  initialRooms: HabitacionCardData[];
  configuracion?: HotelConfiguracionData;
  categorias?: CategoriaHabitacionOption[];
  isAdmin?: boolean;
}

export function RackView({
  initialRooms,
  configuracion,
  categorias = [],
  isAdmin = false,
}: RackViewProps) {
  const router = useRouter();
  const { rooms, kpis, lastEventTime, handleRoomWarning, updateRoom } = useRackRealtime(initialRooms);

  // Filtros
  const [filterEstado, setFilterEstado] = useState<string>('TODOS');
  const [filterCategoria, setFilterCategoria] = useState<string>('TODAS');
  const [filterTurno, setFilterTurno] = useState<string>('TODOS');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Drawer de Detalle (por defecto abierto en habitación 12 si existe)
  const [drawerRoom, setDrawerRoom] = useState<HabitacionCardData | null>(
    () => rooms.find((r) => r.numero === '12') || rooms[0] || null
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Estados de modales interactivos
  const [checkInRoom, setCheckInRoom] = useState<HabitacionCardData | null>(null);
  const [checkOutRoom, setCheckOutRoom] = useState<HabitacionCardData | null>(null);
  const [roomServiceRoom, setRoomServiceRoom] = useState<HabitacionCardData | null>(null);
  const [editRoom, setEditRoom] = useState<HabitacionCardData | null>(null);
  const [isFinishingCleaning, setIsFinishingCleaning] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filtrado reactivo de habitaciones
  const filteredRooms = useMemo(() => {
    const normalize = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase();

    const normalizedFilterCategoria =
      filterCategoria !== 'TODAS' ? normalize(filterCategoria) : null;
    const q = searchQuery.toLowerCase().trim();

    return rooms.filter((room) => {
      // Filtro por Estado
      if (filterEstado !== 'TODOS') {
        if (filterEstado === 'LIBRE' && room.estado_actual !== 'LIBRE') return false;
        if (
          filterEstado === 'OCUPADA' &&
          room.estado_actual !== 'OCUPADA' &&
          room.estado_actual !== 'POR_VENCER' &&
          room.estado_actual !== 'EN_COBRO'
        )
          return false;
        if (filterEstado === 'LIMPIEZA' && room.estado_actual !== 'LIMPIEZA') return false;
        if (filterEstado === 'MANTENIMIENTO' && room.estado_actual !== 'MANTENIMIENTO')
          return false;
      }

      // Filtro por Categoría
      if (normalizedFilterCategoria && normalize(room.categoria.nombre) !== normalizedFilterCategoria) {
        return false;
      }

      // Búsqueda por texto (número, nombre, categoría, patente)
      if (q) {
        const matchNumero = room.numero.toLowerCase().includes(q);
        const matchNombre = room.nombre?.toLowerCase().includes(q) || false;
        const matchCat = room.categoria.nombre.toLowerCase().includes(q);
        const matchPatente =
          room.estadia_activa?.patente_vehiculo?.toLowerCase().includes(q) || false;
        if (!matchNumero && !matchNombre && !matchCat && !matchPatente) return false;
      }

      return true;
    });
  }, [rooms, filterEstado, filterCategoria, searchQuery]);

  const handleSelectRoom = (room: HabitacionCardData) => {
    setDrawerRoom(room);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      setMobileDrawerOpen(true);
    }
  };

  useEffect(() => {
    if (!mobileDrawerOpen || !drawerRoom) return;

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    if (desktopQuery.matches) {
      setMobileDrawerOpen(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };

    const handleViewportChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setMobileDrawerOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    desktopQuery.addEventListener('change', handleViewportChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      desktopQuery.removeEventListener('change', handleViewportChange);
    };
  }, [mobileDrawerOpen, drawerRoom]);

  const handleQuickRegister = () => {
    // Buscar la primera habitación libre disponible
    const libre = rooms.find((r) => r.estado_actual === 'LIBRE');
    if (libre) {
      setCheckInRoom(libre);
    } else {
      setCheckInRoom(rooms[0]);
    }
  };

  const handleFinishCleaning = async (
    room: HabitacionCardData,
    observaciones?: string
  ) => {
    if (isFinishingCleaning) return;
    setActionError(null);
    setIsFinishingCleaning(true);

    try {
      const res = await finalizarLimpiezaAction({
        habitacionId: room.id,
        observaciones: observaciones?.trim() || undefined,
      });

      if (!res.success) {
        setActionError(
          res.error || 'No se pudo finalizar la limpieza de la habitación.'
        );
        return;
      }

      const updatedRoom: HabitacionCardData = {
        ...room,
        estado_actual: 'LIBRE',
        updated_at: new Date().toISOString(),
      };
      updateRoom(room.id, () => updatedRoom);
      setDrawerRoom((prev) => (prev?.id === room.id ? updatedRoom : prev));
      router.refresh();
    } catch {
      setActionError('Ocurrió un error inesperado al finalizar la limpieza.');
    } finally {
      setIsFinishingCleaning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Hero Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground tracking-tight">
            Gestión de habitaciones
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Controlá en tiempo real la ocupación y el estado de cada habitación.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleQuickRegister}
          className="h-auto gap-2 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar estadía</span>
        </Button>
      </div>

      {/* Error Alert Banner */}
      {actionError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Cerrar alerta"
            className="text-destructive/80 hover:text-destructive shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Top 5 KPI Cards Row */}
      <HabitacionesKPICards
        kpis={kpis}
        activeFilter={filterEstado}
        onSelectFilter={(f) => setFilterEstado(f)}
      />

      {/* 3. Filter Controls Row */}
      <Card className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 p-3.5 rounded-2xl bg-card text-card-foreground border border-border ring-0">
        {/* Dropdowns Filters */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-[11px]">Estado:</span>
            <select
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
              className="bg-background border border-input rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring"
            >
              <option value="TODOS">Todos</option>
              <option value="LIBRE">Disponible</option>
              <option value="OCUPADA">Ocupada</option>
              <option value="LIMPIEZA">Limpieza / Ventilación</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-[11px]">Categoría:</span>
            <select
              value={filterCategoria}
              onChange={(e) => setFilterCategoria(e.target.value)}
              className="bg-background border border-input rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring"
            >
              <option value="TODAS">Todas</option>
              <option value="Estándar">Estándar</option>
              <option value="Temática">Temática</option>
              <option value="Superior">Superior</option>
              <option value="Zen">Zen</option>
              <option value="Premium">Premium</option>
              <option value="Swinger">Swinger</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-[11px]">Turno:</span>
            <select
              value={filterTurno}
              onChange={(e) => setFilterTurno(e.target.value)}
              className="bg-background border border-input rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring"
            >
              <option value="TODOS">Todos</option>
              {WORK_SHIFTS.map((shift) => (
                <option key={shift.id} value={shift.id}>
                  {formatShiftOptionLabel(shift)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Search & View Switcher */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar habitación..."
              className="w-full bg-background rounded-xl pl-8 pr-7 h-8 text-xs md:text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-muted border border-border rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vista cuadrícula</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vista lista</span>
            </button>
          </div>
        </div>
      </Card>

      {/* 4. Main Content: Grid / List + Side Drawer */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Rooms Grid or List */}
        <div className="flex-1 min-w-0 w-full">
          {filteredRooms.length === 0 ? (
            <Card className="p-12 text-center rounded-2xl bg-card border border-border ring-0 text-muted-foreground font-mono text-xs">
              No hay habitaciones coincidentes con los filtros seleccionados.
            </Card>
          ) : viewMode === 'list' ? (
            <RoomListTable
              rooms={filteredRooms}
              selectedRoomId={drawerRoom?.id ?? null}
              onSelect={handleSelectRoom}
              onOpenActions={(r) => {
                if (r.estado_actual === 'LIBRE') setCheckInRoom(r);
                else setCheckOutRoom(r);
              }}
              onEditRoom={isAdmin ? (r) => setEditRoom(r) : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredRooms.map((room) => (
                <RoomPhotoCard
                  key={room.id}
                  room={room}
                  isSelected={drawerRoom?.id === room.id}
                  onSelect={handleSelectRoom}
                  onOpenActions={(r) => {
                    if (r.estado_actual === 'LIBRE') setCheckInRoom(r);
                    else setCheckOutRoom(r);
                  }}
                  onEditRoom={isAdmin ? (r) => setEditRoom(r) : undefined}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Detail Drawer (desktop inline) */}
        {drawerRoom && (
          <div className="hidden lg:block shrink-0 lg:w-96 lg:sticky lg:top-20">
            <RoomDetailDrawer
              room={drawerRoom}
              isAdmin={isAdmin}
              isFinishingCleaning={isFinishingCleaning}
              onClose={() => {
                setDrawerRoom(null);
                setMobileDrawerOpen(false);
              }}
              onCheckIn={(r) => setCheckInRoom(r)}
              onCheckOut={(r) => setCheckOutRoom(r)}
              onRoomService={(r) => setRoomServiceRoom(r)}
              onEditRoom={(r) => setEditRoom(r)}
              onFinishCleaning={handleFinishCleaning}
            />
          </div>
        )}
      </div>

      {/* Mobile Detail Drawer (bottom sheet overlay) */}
      {mobileDrawerOpen && drawerRoom && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end justify-center bg-black/50"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[88dvh] overflow-y-auto rounded-t-2xl bg-card border-t shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <RoomDetailDrawer
              room={drawerRoom}
              isAdmin={isAdmin}
              isFinishingCleaning={isFinishingCleaning}
              onClose={() => setMobileDrawerOpen(false)}
              onCheckIn={(r) => {
                setMobileDrawerOpen(false);
                setCheckInRoom(r);
              }}
              onCheckOut={(r) => {
                setMobileDrawerOpen(false);
                setCheckOutRoom(r);
              }}
              onRoomService={(r) => {
                setMobileDrawerOpen(false);
                setRoomServiceRoom(r);
              }}
              onEditRoom={(r) => {
                setMobileDrawerOpen(false);
                setEditRoom(r);
              }}
              onFinishCleaning={handleFinishCleaning}
            />
          </div>
        </div>
      )}

      {/* Modal 1: Check-in Express */}
      {checkInRoom && (
        <CheckInModal
          room={checkInRoom}
          isOpen={!!checkInRoom}
          configuracion={configuracion}
          onClose={() => setCheckInRoom(null)}
          onSuccess={(info) => {
            const durMin = info?.duracionMinutos || 90;
            const updatedRoom: HabitacionCardData = {
              ...checkInRoom,
              estado_actual: 'OCUPADA',
              ...(info?.estadiaId
                ? {
                    estadia_activa: {
                      id: info.estadiaId,
                      fecha_ingreso: new Date().toISOString(),
                      fecha_vencimiento_estimada: new Date(
                        Date.now() + durMin * 60 * 1000
                      ).toISOString(),
                      es_pernocte: false,
                      patente_vehiculo: null,
                      monto_tiempo: info?.montoBase || 11000,
                      monto_consumos: 0,
                      duracion_minutos: durMin,
                      esquema_tarifa: info?.esquemaTarifa || 'L_J',
                    },
                  }
                : {}),
            };
            updateRoom(checkInRoom.id, () => updatedRoom);
            setDrawerRoom(updatedRoom);
            router.refresh();
          }}
        />
      )}

      {/* Modal 2: Check-out y Liquidación Multimedio */}
      {checkOutRoom && (
        <CheckOutModal
          room={checkOutRoom}
          isOpen={!!checkOutRoom}
          configuracion={configuracion}
          onClose={() => setCheckOutRoom(null)}
          onSuccess={() => {
            const updatedRoom: HabitacionCardData = {
              ...checkOutRoom,
              estado_actual: 'LIMPIEZA',
              updated_at: new Date().toISOString(),
              estadia_activa: null,
            };
            updateRoom(checkOutRoom.id, () => updatedRoom);
            setDrawerRoom(updatedRoom);
          }}
        />
      )}

      {/* Modal 3: Bar & Room Service */}
      {roomServiceRoom && (
        <RoomServiceModal
          room={roomServiceRoom}
          isOpen={!!roomServiceRoom}
          onClose={() => setRoomServiceRoom(null)}
          onSuccess={(totalConsumosActualizado) => {
            if (roomServiceRoom.estadia_activa) {
              const updatedRoom: HabitacionCardData = {
                ...roomServiceRoom,
                estadia_activa: {
                  ...roomServiceRoom.estadia_activa,
                  monto_consumos: totalConsumosActualizado,
                },
              };
              updateRoom(roomServiceRoom.id, () => updatedRoom);
              setRoomServiceRoom(updatedRoom);
              setDrawerRoom(updatedRoom);
            }
            router.refresh();
          }}
        />
      )}

      {/* Modal 4: Editar / Eliminar Habitación (ADMIN) */}
      {isAdmin && editRoom && (
        <EditHabitacionModal
          key={editRoom.id}
          room={editRoom}
          categorias={categorias}
          isOpen={!!editRoom}
          onClose={() => setEditRoom(null)}
          onUpdated={(updated) => {
            updateRoom(updated.id, () => updated);
            setDrawerRoom(updated);
            router.refresh();
          }}
          onDeleted={() => {
            setDrawerRoom(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
