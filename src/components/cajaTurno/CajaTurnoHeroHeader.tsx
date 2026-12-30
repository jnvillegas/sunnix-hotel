'use client';

import React from 'react';
import { History } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

interface CajaTurnoHeroHeaderProps {
  showHistorialLink?: boolean;
}

export function CajaTurnoHeroHeader({
  showHistorialLink = false,
}: CajaTurnoHeroHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Cierres de caja por turno
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Controlá los ingresos, egresos y cierres de cada turno. Toda la información clara y segura.
        </p>
      </div>

      {showHistorialLink && (
        <Link
          href="/dashboard/auditoria"
          className={buttonVariants({
            variant: 'outline',
            size: 'lg',
            className:
              'h-auto gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm cursor-pointer self-start sm:self-auto',
          })}
        >
          <History className="w-4 h-4 text-muted-foreground" />
          <span>Historial de cierres</span>
        </Link>
      )}
    </div>
  );
}
