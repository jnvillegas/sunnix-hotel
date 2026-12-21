'use client';

import React, { useState } from 'react';
import type { PersonalInfoData, PersonalInfoItem } from '@/types';
import { PersonalHeroHeader } from './PersonalHeroHeader';
import { PersonalKPICards } from './PersonalKPICards';
import { PersonalFilterBar } from './PersonalFilterBar';
import { PersonalTable } from './PersonalTable';
import { PersonalDetailDrawer } from './PersonalDetailDrawer';
import { PersonalAnalyticsWidgets } from './PersonalAnalyticsWidgets';

interface PersonalViewProps {
  initialData: PersonalInfoData;
}

export function PersonalView({ initialData }: PersonalViewProps) {
  const [filtroTurno, setFiltroTurno] = useState('TODOS');
  const [filtroCargo, setFiltroCargo] = useState('TODOS');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedEmpleado, setSelectedEmpleado] = useState<PersonalInfoItem | null>(
    initialData.empleados[0] || null
  );

  const filteredEmpleados = initialData.empleados.filter((emp) => {
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = emp.nombreCompleto.toLowerCase().includes(q);
      const matchDni = emp.dni.includes(q);
      if (!matchName && !matchDni) return false;
    }

    if (filtroTurno !== 'TODOS' && emp.turno !== filtroTurno) {
      return false;
    }

    if (filtroCargo !== 'TODOS' && emp.cargo !== filtroCargo) {
      return false;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PersonalHeroHeader />

      {/* 4 KPI Cards */}
      <PersonalKPICards kpis={initialData.kpis} />

      {/* Filters Bar */}
      <PersonalFilterBar
        filtroTurno={filtroTurno}
        onTurnoChange={setFiltroTurno}
        filtroCargo={filtroCargo}
        onCargoChange={setFiltroCargo}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Master 2-column Layout: Central Table + Right Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8">
          <PersonalTable
            empleados={filteredEmpleados}
            selectedEmpleadoId={selectedEmpleado?.id}
            onSelectEmpleado={(emp) => setSelectedEmpleado(emp)}
          />
        </div>

        <div className="lg:col-span-4 sticky top-20">
          <PersonalDetailDrawer empleado={selectedEmpleado} />
        </div>
      </div>

      {/* Bottom 2 Analytics Widgets */}
      <PersonalAnalyticsWidgets
        personalPorCargo={initialData.personalPorCargo}
        personalPorTurno={initialData.personalPorTurno}
      />
    </div>
  );
}
