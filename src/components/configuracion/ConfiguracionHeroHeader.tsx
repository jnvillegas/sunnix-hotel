'use client';

import React from 'react';
import { Save, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ConfiguracionHeroHeaderProps {
  onSave: () => void;
  onReset: () => void;
  isSaving: boolean;
  hasChanges: boolean;
}

export function ConfiguracionHeroHeader({
  onSave,
  onReset,
  isSaving,
  hasChanges,
}: ConfiguracionHeroHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Configuración del sistema
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Parámetros globales del establecimiento, motor de tarifas, reglas operativas y domótica.
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto">
        {hasChanges && (
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            disabled={isSaving}
            className="gap-2 h-10 px-3.5 rounded-xl text-xs sm:text-sm cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer</span>
          </Button>
        )}

        <Button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="gap-2 h-10 px-5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Guardando...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Guardar configuración</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
