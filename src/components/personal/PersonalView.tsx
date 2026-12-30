'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { PersonalInfoData, PersonalInfoItem, RolUsuario } from '@/types';
import { toggleActivoPersonalAction } from '@/actions/personal';
import { PersonalHeroHeader } from './PersonalHeroHeader';
import { PersonalKPICards } from './PersonalKPICards';
import { PersonalFilterBar } from './PersonalFilterBar';
import { PersonalTable } from './PersonalTable';
import { PersonalDetailDrawer } from './PersonalDetailDrawer';
import { PersonalAnalyticsWidgets } from './PersonalAnalyticsWidgets';
import { PersonalFormDialog } from './PersonalFormDialog';
import { ResetPasswordDialog } from './ResetPasswordDialog';

interface PersonalViewProps {
  initialData: PersonalInfoData;
  usuarioRol: RolUsuario;
  currentUserId: string;
}

export function PersonalView({
  initialData,
  usuarioRol,
  currentUserId,
}: PersonalViewProps) {
  const router = useRouter();
  const canManage = usuarioRol === 'ADMIN';

  const [filtroTurno, setFiltroTurno] = useState('TODOS');
  const [filtroCargo, setFiltroCargo] = useState('TODOS');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedEmpleadoId, setSelectedEmpleadoId] = useState<string | null>(
    initialData.empleados[0]?.id ?? null
  );

  const [formDialogState, setFormDialogState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    empleado: PersonalInfoItem | null;
    nonce: number;
  }>({
    open: false,
    mode: 'create',
    empleado: null,
    nonce: 0,
  });

  const [resetDialogState, setResetDialogState] = useState<{
    open: boolean;
    empleado: PersonalInfoItem | null;
    nonce: number;
  }>({
    open: false,
    empleado: null,
    nonce: 0,
  });

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [isTogglingActive, startToggleTransition] = useTransition();

  const selectedEmpleado =
    initialData.empleados.find((emp) => emp.id === selectedEmpleadoId) ??
    initialData.empleados[0] ??
    null;

  const filteredEmpleados = initialData.empleados.filter((emp) => {
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = emp.nombreCompleto.toLowerCase().includes(q);
      const matchDni = emp.dni.toLowerCase().includes(q);
      const matchUsername = emp.username?.toLowerCase().includes(q) ?? false;
      if (!matchName && !matchDni && !matchUsername) return false;
    }

    if (filtroTurno !== 'TODOS' && emp.turno !== filtroTurno) {
      return false;
    }

    if (filtroCargo !== 'TODOS' && emp.cargo !== filtroCargo) {
      return false;
    }

    return true;
  });

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const handleOpenCreate = () => {
    setFeedback(null);
    setFormDialogState((prev) => ({
      open: true,
      mode: 'create',
      empleado: null,
      nonce: prev.nonce + 1,
    }));
  };

  const handleOpenEdit = (emp: PersonalInfoItem) => {
    setFeedback(null);
    setSelectedEmpleadoId(emp.id);
    setFormDialogState((prev) => ({
      open: true,
      mode: 'edit',
      empleado: emp,
      nonce: prev.nonce + 1,
    }));
  };

  const handleOpenResetPassword = (emp: PersonalInfoItem) => {
    setFeedback(null);
    setSelectedEmpleadoId(emp.id);
    setResetDialogState((prev) => ({
      open: true,
      empleado: emp,
      nonce: prev.nonce + 1,
    }));
  };

  const handleToggleActive = (emp: PersonalInfoItem) => {
    setFeedback(null);
    const nextActivo = !emp.activo;

    startToggleTransition(async () => {
      const res = await toggleActivoPersonalAction({
        id: emp.id,
        activo: nextActivo,
      });

      if (!res.ok) {
        showFeedback('error', res.error);
        return;
      }

      showFeedback(
        'success',
        nextActivo
          ? `Se reactivó la cuenta de ${emp.nombreCompleto}.`
          : `Se desactivó la cuenta de ${emp.nombreCompleto}.`
      );
      router.refresh();
    });
  };

  const handleMutationSuccess = (message: string) => {
    showFeedback('success', message);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PersonalHeroHeader
        canManage={canManage}
        onCreateClick={handleOpenCreate}
      />

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-400'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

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
            onSelectEmpleado={(emp) => setSelectedEmpleadoId(emp.id)}
            canManage={canManage}
            onEditEmpleado={handleOpenEdit}
          />
        </div>

        <div className="lg:col-span-4 sticky top-20">
          <PersonalDetailDrawer
            empleado={selectedEmpleado}
            canManage={canManage}
            currentUserId={currentUserId}
            isTogglingActive={isTogglingActive}
            onEdit={handleOpenEdit}
            onResetPassword={handleOpenResetPassword}
            onToggleActive={handleToggleActive}
          />
        </div>
      </div>

      {/* Bottom 2 Analytics Widgets */}
      <PersonalAnalyticsWidgets
        personalPorCargo={initialData.personalPorCargo}
        personalPorTurno={initialData.personalPorTurno}
      />

      {/* Admin Dialogs */}
      {canManage && (
        <>
          <PersonalFormDialog
            key={`form-${formDialogState.mode}-${formDialogState.empleado?.id ?? 'new'}-${formDialogState.nonce}`}
            open={formDialogState.open}
            onOpenChange={(open) =>
              setFormDialogState((prev) => ({ ...prev, open }))
            }
            mode={formDialogState.mode}
            empleado={formDialogState.empleado}
            currentUserId={currentUserId}
            onSuccess={handleMutationSuccess}
          />

          <ResetPasswordDialog
            key={`reset-${resetDialogState.empleado?.id ?? 'none'}-${resetDialogState.nonce}`}
            open={resetDialogState.open}
            onOpenChange={(open) =>
              setResetDialogState((prev) => ({ ...prev, open }))
            }
            empleado={resetDialogState.empleado}
            onSuccess={handleMutationSuccess}
          />
        </>
      )}
    </div>
  );
}
