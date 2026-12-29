'use client';

import type { HabitacionCardData, EstadoHabitacion } from '@/types';
import { RoomTimer } from './RoomTimer';
import { Badge } from '@/components/ui/badge';
import {
  Car,
  CheckCircle2,
  Moon,
  Receipt,
  Sparkles,
  Users,
  Wrench,
  AlertTriangle,
} from 'lucide-react';

interface RoomCardProps {
  room: HabitacionCardData;
  nowMs?: number | null;
  warningMinutes?: number;
  onSelect?: (room: HabitacionCardData) => void;
  onWarningAlert?: (room: HabitacionCardData) => void;
  onRoomService?: (room: HabitacionCardData) => void;
}

export function RoomCard({
  room,
  nowMs,
  warningMinutes,
  onSelect,
  onWarningAlert,
  onRoomService,
}: RoomCardProps) {
  const { estado_actual, numero, categoria, estadia_activa } = room;

  const config = getStatusVisualConfig(estado_actual);

  return (
    <div
      onClick={() => onSelect?.(room)}
      className={`group relative flex flex-col justify-between p-3.5 rounded-xl border text-card-foreground transition-all duration-200 cursor-pointer select-none ${config.cardStyles}`}
    >
      {/* Top Header: Room Number & Status Badge */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-xl sm:text-2xl font-bold font-mono tracking-tight text-card-foreground">
            {numero}
          </span>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-0.5 truncate max-w-[110px]">
            {categoria.nombre}
          </p>
        </div>

        <Badge
          variant="outline"
          className={`flex items-center gap-1 px-2 py-0.5 h-auto rounded text-[10px] font-mono font-semibold uppercase tracking-wider ${config.badgeStyles}`}
        >
          {config.icon}
          <span>{config.label}</span>
        </Badge>
      </div>

      {/* Middle/Bottom: Active Stay Info or Status Details */}
      <div className="mt-3 pt-2.5 border-t border-border flex flex-col gap-1.5">
        {estadia_activa ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <RoomTimer
                fechaVencimiento={estadia_activa.fecha_vencimiento_estimada}
                nowMs={nowMs}
                warningMinutes={warningMinutes}
                onWarning={() => onWarningAlert?.(room)}
              />

              {estadia_activa.es_pernocte && (
                <Badge
                  variant="outline"
                  className="flex items-center gap-0.5 px-1.5 py-0.5 h-auto rounded text-[9px] font-mono bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25"
                >
                  <Moon className="w-2.5 h-2.5" />
                  <span>PERNOCTE</span>
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-muted-foreground">
              {estadia_activa.patente_vehiculo ? (
                <div className="flex items-center gap-1">
                  <Car className="w-3 h-3 text-muted-foreground shrink-0" />
                  <span className="tracking-wider bg-muted px-1 rounded text-foreground">
                    {estadia_activa.patente_vehiculo}
                  </span>
                </div>
              ) : (
                <span />
              )}

              {/* Botón rápido de Room Service */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRoomService?.(room);
                }}
                title="Cargar Room Service / Bar"
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary hover:bg-amber-500 hover:text-zinc-950 border border-border text-amber-700 dark:text-amber-300 text-[10px] font-mono transition-colors cursor-pointer"
              >
                <span>Bar</span>
                {estadia_activa.monto_consumos ? (
                  <span className="font-bold">
                    (${Math.round(estadia_activa.monto_consumos / 1000)}k)
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground py-0.5">
            <span className="text-[10px] uppercase tracking-wide">
              {config.hint}
            </span>
            <span className="text-[9px] opacity-70">Fondo libre</span>
          </div>
        )}
      </div>

      {/* Pulsing indicator dot on top right corner */}
      <div className="absolute top-2 right-2 flex h-2 w-2">
        {estado_actual === 'POR_VENCER' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${config.dotColor}`}
        />
      </div>
    </div>
  );
}

function getStatusVisualConfig(estado: EstadoHabitacion) {
  switch (estado) {
    case 'LIBRE':
      return {
        label: 'Libre',
        hint: 'Disponible',
        icon: <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />,
        dotColor: 'bg-emerald-500',
        badgeStyles:
          'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
        cardStyles:
          'bg-card border-emerald-500/25 hover:border-emerald-500/60 hover:shadow-md',
      };
    case 'OCUPADA':
      return {
        label: 'Ocupada',
        hint: 'En Estadía',
        icon: <Users className="w-3 h-3 text-red-600 dark:text-red-400" />,
        dotColor: 'bg-red-500',
        badgeStyles: 'bg-red-500/10 border-red-500/25 text-red-700 dark:text-red-400',
        cardStyles: 'bg-card border-red-500/30 hover:border-red-500/60 hover:shadow-md',
      };
    case 'POR_VENCER':
      return {
        label: 'Por Vencer',
        hint: 'Límite Turno',
        icon: <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />,
        dotColor: 'bg-amber-400',
        badgeStyles:
          'bg-amber-500/15 border-amber-500/50 text-amber-800 dark:text-amber-300 animate-pulse',
        cardStyles:
          'bg-amber-500/5 border-amber-500 shadow-md ring-1 ring-amber-500/50 animate-pulse',
      };
    case 'EN_COBRO':
      return {
        label: 'En Cobro',
        hint: 'Salida Pedida',
        icon: <Receipt className="w-3 h-3 text-purple-600 dark:text-purple-400" />,
        dotColor: 'bg-purple-500',
        badgeStyles:
          'bg-purple-500/10 border-purple-500/25 text-purple-700 dark:text-purple-300',
        cardStyles:
          'bg-card border-purple-500/35 hover:border-purple-500/70 hover:shadow-md',
      };
    case 'LIMPIEZA':
      return {
        label: 'Limpieza / Ventilación',
        hint: 'En rotación',
        icon: <Sparkles className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />,
        dotColor: 'bg-cyan-500',
        badgeStyles: 'bg-cyan-500/10 border-cyan-500/25 text-cyan-700 dark:text-cyan-300',
        cardStyles: 'bg-card border-cyan-500/30 hover:border-cyan-500/60 hover:shadow-md',
      };
    case 'MANTENIMIENTO':
    case 'BLOQUEADA':
    default:
      return {
        label: estado === 'BLOQUEADA' ? 'Bloqueada' : 'Mantenim.',
        hint: 'Fuera Servicio',
        icon: <Wrench className="w-3 h-3 text-muted-foreground" />,
        dotColor: 'bg-muted-foreground',
        badgeStyles: 'bg-muted border-border text-muted-foreground',
        cardStyles:
          'bg-card/60 border-border opacity-75 hover:opacity-100 hover:border-foreground/25',
      };
  }
}
