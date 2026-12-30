'use client';

import React from 'react';
import Image from 'next/image';
import {
  AtSign,
  Briefcase,
  Calendar,
  Clock,
  CreditCard,
  KeyRound,
  Pencil,
  Phone,
  Shield,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { PersonalInfoItem, RolUsuario } from '@/types';

const ROLE_LABELS: Record<RolUsuario, string> = {
  ADMIN: 'Administrador',
  SUPERVISOR: 'Supervisor',
  RECEPCIONISTA: 'Recepcionista',
  MUCAMA: 'Mucama',
};

interface PersonalDetailDrawerProps {
  empleado: PersonalInfoItem | null;
  onClose?: () => void;
  canManage?: boolean;
  currentUserId?: string;
  isTogglingActive?: boolean;
  onEdit?: (emp: PersonalInfoItem) => void;
  onResetPassword?: (emp: PersonalInfoItem) => void;
  onToggleActive?: (emp: PersonalInfoItem) => void;
}

export function PersonalDetailDrawer({
  empleado,
  onClose,
  canManage = false,
  currentUserId,
  isTogglingActive = false,
  onEdit,
  onResetPassword,
  onToggleActive,
}: PersonalDetailDrawerProps) {
  if (!empleado) {
    return (
      <Card className="rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground text-xs shadow-sm ring-0">
        Seleccione una persona del listado para ver su ficha de información.
      </Card>
    );
  }

  const isCurrentUser = Boolean(currentUserId && empleado.id === currentUserId);

  return (
    <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm gap-4 ring-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-foreground tracking-tight">
            Ficha del personal
          </h3>
          <Badge
            variant="outline"
            className={`px-2 py-0 text-[10px] font-semibold ${
              empleado.activo
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25'
            }`}
          >
            {empleado.activo ? 'Activo' : 'Inactivo'}
          </Badge>
        </div>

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
        <div className="min-w-0">
          <h4 className="text-sm font-extrabold text-foreground truncate">
            {empleado.nombreCompleto}
          </h4>
          <span className="text-xs text-muted-foreground font-medium">
            {ROLE_LABELS[empleado.rol] ?? empleado.cargo}
          </span>
        </div>
      </div>

      {/* Information Details */}
      <div className="space-y-3 text-xs pt-1">
        <div className="flex items-center gap-2.5 text-foreground/80">
          <AtSign className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          <span className="text-muted-foreground">Usuario:</span>
          <span className="font-mono text-foreground font-medium">
            {empleado.username
              ? empleado.username
              : empleado.tieneAcceso
              ? 'Acceso por correo'
              : 'Sin acceso al sistema'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-muted-foreground">Rol del sistema:</span>
          <span className="text-foreground font-medium">
            {ROLE_LABELS[empleado.rol]}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <CreditCard className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground">DNI:</span>
          <span className="font-mono text-foreground font-medium">{empleado.dni}</span>
        </div>

        <div className="flex items-center gap-2.5 text-foreground/80">
          <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="text-muted-foreground">Área:</span>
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

      {/* Admin Actions */}
      {canManage && (
        <>
          <Separator />
          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onEdit?.(empleado)}
              className="w-full h-9 rounded-xl text-xs font-semibold justify-start gap-2 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Editar datos</span>
            </Button>

            {empleado.tieneAcceso && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onResetPassword?.(empleado)}
                className="w-full h-9 rounded-xl text-xs font-semibold justify-start gap-2 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Cambiar contraseña</span>
              </Button>
            )}

            <Button
              type="button"
              variant={empleado.activo ? 'destructive' : 'default'}
              disabled={isCurrentUser || isTogglingActive}
              onClick={() => onToggleActive?.(empleado)}
              className="w-full h-9 rounded-xl text-xs font-semibold justify-start gap-2 cursor-pointer"
            >
              {empleado.activo ? (
                <>
                  <UserX className="w-3.5 h-3.5" />
                  <span>
                    {isTogglingActive
                      ? 'Actualizando...'
                      : isCurrentUser
                      ? 'Cuenta actual (no desactivable)'
                      : 'Desactivar cuenta'}
                  </span>
                </>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isTogglingActive ? 'Actualizando...' : 'Reactivar cuenta'}</span>
                </>
              )}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
