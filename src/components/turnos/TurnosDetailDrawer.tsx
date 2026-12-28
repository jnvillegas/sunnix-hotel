'use client';

import React from 'react';
import Image from 'next/image';
import {
  X,
  Phone,
  Car,
  Clock,
  Play,
  Trash2,
} from 'lucide-react';
import type { ReservaTurnoItem } from '@/types';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface TurnosDetailDrawerProps {
  reserva: ReservaTurnoItem | null;
  onClose: () => void;
  onCancelarReserva: (id: string) => Promise<void>;
}

export function TurnosDetailDrawer({
  reserva,
  onClose,
  onCancelarReserva,
}: TurnosDetailDrawerProps) {
  if (!reserva) {
    return (
      <Card className="rounded-2xl border border-border bg-card ring-0 py-0 shadow-sm">
        <CardContent className="p-6 text-center text-muted-foreground text-xs">
          Hacé click en una reserva de la lista para ver su detalle y gestionar el ingreso.
        </CardContent>
      </Card>
    );
  }

  const saldoPendiente = Math.max(0, reserva.montoTotal - reserva.montoSena);

  return (
    <Card className="rounded-2xl border border-border bg-card ring-0 py-0 shadow-sm">
      <CardContent className="p-5 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-sm font-bold text-foreground tracking-tight truncate">
              Reserva {reserva.habitacionNumero} - {reserva.categoria}
            </h3>
            <Badge
              variant="outline"
              className="h-auto px-2 py-0.5 text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
            >
              {reserva.tipoTurno}
            </Badge>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <Separator />

        {/* Photo */}
        <div className="relative rounded-xl overflow-hidden h-36 bg-muted border border-border">
          <Image
            src={reserva.fotoUrl}
            alt={reserva.habitacionNumero}
            fill
            sizes="(max-width: 1024px) 100vw, 400px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <div className="absolute bottom-2.5 left-3">
            <span className="text-white font-extrabold text-base">
              Suite {reserva.habitacionNumero}
            </span>
            <span className="text-white/80 text-xs block">
              {reserva.categoria}
            </span>
          </div>
        </div>

        {/* Huésped Details */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between py-1 border-b border-border">
            <span className="text-muted-foreground">Huésped:</span>
            <span className="font-semibold text-foreground">{reserva.huespedNombre}</span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-border">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Contacto:</span>
            </span>
            <span className="font-mono text-foreground">{reserva.telefono}</span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-border">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Vehículo:</span>
            </span>
            <span className="font-mono font-bold text-foreground">
              {reserva.patenteVehiculo || 'Sin vehículo'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-border">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span>Horario programado:</span>
            </span>
            <span className="font-mono font-bold text-foreground">
              {reserva.horarioInicio} a {reserva.horarioFin}
            </span>
          </div>
        </div>

        {/* Financials Box */}
        <div className="p-3.5 rounded-xl bg-muted/50 border border-border space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Monto total:</span>
            <span className="font-mono font-bold text-foreground">
              $ {reserva.montoTotal.toLocaleString('es-AR')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Seña abonada:</span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
              $ {reserva.montoSena.toLocaleString('es-AR')}
            </span>
          </div>
          <Separator className="my-1" />
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-amber-700 dark:text-amber-400 font-semibold">
              Saldo a cobrar:
            </span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
              $ {saldoPendiente.toLocaleString('es-AR')}
            </span>
          </div>
        </div>

        {/* Observaciones */}
        {reserva.observaciones && (
          <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground italic">
            &ldquo;{reserva.observaciones}&rdquo;
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2 pt-2">
          <Link
            href="/dashboard"
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all shadow-sm"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Iniciar Check-in express</span>
          </Link>

          <Button
            type="button"
            variant="destructive"
            onClick={() => onCancelarReserva(reserva.id)}
            className="w-full h-9 rounded-xl border border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400 hover:bg-red-500/20 font-semibold text-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Cancelar reserva</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
