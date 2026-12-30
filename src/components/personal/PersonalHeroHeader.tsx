'use client';

import React from 'react';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PersonalHeroHeaderProps {
  canManage?: boolean;
  onCreateClick?: () => void;
}

export function PersonalHeroHeader({
  canManage = false,
  onCreateClick,
}: PersonalHeroHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Información del personal
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Directorio de legajos, cargos, turnos asignados y credenciales de acceso del personal.
        </p>
      </div>

      {canManage && onCreateClick && (
        <Button
          type="button"
          onClick={onCreateClick}
          className="h-9 rounded-xl px-4 text-xs font-semibold gap-2 self-start sm:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nuevo personal</span>
        </Button>
      )}
    </div>
  );
}
