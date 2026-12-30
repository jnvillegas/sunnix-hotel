import React from 'react';
import type {
  CajaPorTurnoData,
  ControlLimpiezaData,
  HabitacionCardData,
} from '@/types';
import type { NotificacionOperativa } from '@/actions/notificaciones';
import {
  getCurrentShift,
  getShiftById,
  isWorkShiftId,
} from '@/lib/shifts/workShifts';
import { ExecutiveHeroHeader } from './ExecutiveHeroHeader';
import { ExecutiveKPICards } from './ExecutiveKPICards';
import { ExecutiveMiniRack } from './ExecutiveMiniRack';
import { ExecutiveAlertsTimeline } from './ExecutiveAlertsTimeline';
import { ExecutiveTurnoFinanceSummary } from './ExecutiveTurnoFinanceSummary';

interface ExecutiveDashboardViewProps {
  initialRooms: HabitacionCardData[];
  cajaData: CajaPorTurnoData;
  notificaciones: NotificacionOperativa[];
  limpiezaData: ControlLimpiezaData;
}

export function ExecutiveDashboardView({
  initialRooms,
  cajaData,
  notificaciones,
  limpiezaData,
}: ExecutiveDashboardViewProps) {
  const activeShift =
    cajaData.turnoActivoId && isWorkShiftId(cajaData.turnoActivoId)
      ? getShiftById(cajaData.turnoActivoId)
      : getCurrentShift();

  return (
    <div className="space-y-6">
      {/* 1. Header Hero con accesos directos */}
      <ExecutiveHeroHeader />

      {/* 2. KPIs Ejecutivos en vivo */}
      <ExecutiveKPICards
        activeShift={activeShift}
        rooms={initialRooms}
        cajaData={cajaData}
        notificaciones={notificaciones}
        limpiezaData={limpiezaData}
      />

      {/* 3. Mini-Rack táctico de ocupación */}
      <ExecutiveMiniRack rooms={initialRooms} />

      {/* 4. Alertas operativas prioritarias y Feed de actividad reciente */}
      <ExecutiveAlertsTimeline
        activeShift={activeShift}
        notificaciones={notificaciones}
        cajaData={cajaData}
      />

      {/* 5. Resumen financiero y de caja del turno */}
      <ExecutiveTurnoFinanceSummary
        activeShift={activeShift}
        cajaData={cajaData}
      />
    </div>
  );
}
