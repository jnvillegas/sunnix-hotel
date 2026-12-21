'use client';

import React from 'react';

export function PersonalHeroHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Información del personal
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Directorio de legajos, cargos, turnos asignados y datos de contacto del personal.
        </p>
      </div>
    </div>
  );
}
