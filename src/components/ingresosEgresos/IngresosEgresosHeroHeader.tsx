'use client';

import React from 'react';
import { Plus, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface IngresosEgresosHeroHeaderProps {
  onOpenNuevoMovimiento: () => void;
  onExportCSV: () => void;
}

export function IngresosEgresosHeroHeader({
  onOpenNuevoMovimiento,
  onExportCSV,
}: IngresosEgresosHeroHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Ingresos y egresos
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Control financiero integral, flujo de caja y libro mayor de tesorería en tiempo real.
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onExportCSV}
          className="h-10 rounded-xl px-4 font-semibold text-xs sm:text-sm cursor-pointer"
        >
          <Download className="w-4 h-4 text-muted-foreground" />
          <span>Exportar libro</span>
        </Button>

        <Button
          type="button"
          size="lg"
          onClick={onOpenNuevoMovimiento}
          className="h-10 rounded-xl px-5 font-semibold text-xs sm:text-sm shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar movimiento</span>
        </Button>
      </div>
    </div>
  );
}
