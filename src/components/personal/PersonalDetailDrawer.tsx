'use client';

import React from 'react';
import Image from 'next/image';
import {
  CreditCard,
  Calendar,
  Clock,
  Phone,
  Briefcase,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { PersonalInfoItem } from '@/types';

interface PersonalDetailDrawerProps {
  empleado: PersonalInfoItem | null;
  onClose?: () => void;
}

export function PersonalDetailDrawer({
  empleado,
  onClose,
}: PersonalDetailDrawerProps) {
  if (!empleado) {
    return (
      <Card className="rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground text-xs shadow-sm ring-0">
        Seleccione una persona del listado para ver su ficha de información.
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm gap-4 ring-0">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-foreground tracking-tight">
          Ficha del personal
        </h3>

        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      <Separator />

      {/* Avatar & Profile */}
      <div className="flex items-center gap-3.5">
        <div className="relative w-12 h-12 rounded-full overflow-hidden bg-muted shrink-0 border border-border">
          <Image
            src={empleado.avatarUrl}
            alt={empleado.nombreCompleto}
            width={48}
            height={48}
            sizes="48px"
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h4 className="text-sm font-extrabold text-foreground">
            {empleado.nombreCompleto}
          </h4>
          <span className="text-xs text-muted-foreground font-medium">
            {empleado.cargo}
          </span>
        </div>
      </div>

      {/* Information Details */}
      <div className="space-y-3 text-xs pt-1">
        <div className="flex items-center gap-2.5 text-foreground/80">
          <CreditCard className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground">DNI:</span>
          <span className="font-mono text-foreground font-medium">{empleado.dni}</span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="text-muted-foreground">Cargo:</span>
          <span className="text-foreground font-medium">{empleado.cargo}</span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-muted-foreground">Turno asignado:</span>
          <span className="text-foreground font-medium">{empleado.turno}</span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <Clock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
          <span className="text-muted-foreground">Horario:</span>
          <span className="font-mono text-foreground font-medium">
            {empleado.horarioProgramado}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <Phone className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span className="text-muted-foreground">Teléfono:</span>
          <span className="font-mono text-foreground font-medium">
            {empleado.telefono}
          </span>
        </div>
      </div>
    </Card>
  );
}
