'use client';

import React, { useState, useTransition } from 'react';
import { AlertCircle, ChevronDown, Eye, EyeOff, KeyRound, UserPlus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  crearPersonalAction,
  editarPersonalAction,
} from '@/actions/personal';
import { WORK_SHIFTS, formatShiftOptionLabel } from '@/lib/shifts/workShifts';
import type { PersonalInfoItem, RolUsuario, TurnoLaboral } from '@/types';

const ROLE_OPTIONS: Array<{ value: RolUsuario; label: string }> = [
  { value: 'RECEPCIONISTA', label: 'Recepcionista' },
  { value: 'MUCAMA', label: 'Mucama' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'ADMIN', label: 'Administrador' },
];

interface PersonalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  empleado?: PersonalInfoItem | null;
  currentUserId?: string;
  onSuccess: (message: string) => void;
}

export function PersonalFormDialog({
  open,
  onOpenChange,
  mode,
  empleado,
  currentUserId,
  onSuccess,
}: PersonalFormDialogProps) {
  const isEdit = mode === 'edit' && Boolean(empleado);
  const isSelf = Boolean(isEdit && empleado && currentUserId && empleado.id === currentUserId);

  const [nombreCompleto, setNombreCompleto] = useState(
    isEdit && empleado ? empleado.nombreCompleto : ''
  );
  const [rol, setRol] = useState<RolUsuario>(
    isEdit && empleado ? empleado.rol : 'RECEPCIONISTA'
  );
  const [turno, setTurno] = useState<TurnoLaboral>(
    isEdit && empleado ? empleado.turno : 'Mañana'
  );
  const [dni, setDni] = useState(
    isEdit && empleado && empleado.dni !== '—' ? empleado.dni : ''
  );
  const [telefono, setTelefono] = useState(
    isEdit && empleado && empleado.telefono !== '—' ? empleado.telefono : ''
  );
  const [tieneAcceso, setTieneAcceso] = useState(
    isEdit && empleado ? empleado.tieneAcceso : true
  );
  const [habilitarAcceso, setHabilitarAcceso] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleRoleChange = (nextRol: RolUsuario) => {
    setRol(nextRol);
    if (!isEdit) {
      setTieneAcceso(nextRol !== 'MUCAMA');
    } else if (empleado && !empleado.tieneAcceso && nextRol !== 'MUCAMA') {
      setHabilitarAcceso(true);
    }
  };

  const showCreateAccessFields = !isEdit && (rol !== 'MUCAMA' || tieneAcceso);
  const canEnableAccessOnEdit = Boolean(isEdit && empleado && !empleado.tieneAcceso);
  const showEditAccessFields = canEnableAccessOnEdit && habilitarAcceso;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      if (isEdit && empleado) {
        const res = await editarPersonalAction({
          id: empleado.id,
          nombre_completo: nombreCompleto,
          rol,
          turno,
          dni,
          telefono,
          habilitar_acceso: showEditAccessFields,
          username: showEditAccessFields ? username : undefined,
          password: showEditAccessFields ? password : undefined,
        });

        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }

        onOpenChange(false);
        onSuccess('Datos del personal actualizados correctamente.');
        return;
      }

      const res = await crearPersonalAction({
        nombre_completo: nombreCompleto,
        rol,
        turno,
        dni,
        telefono,
        tiene_acceso: rol !== 'MUCAMA' ? true : tieneAcceso,
        username: showCreateAccessFields ? username : undefined,
        password: showCreateAccessFields ? password : undefined,
      });

      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      onOpenChange(false);
      onSuccess('Personal registrado correctamente.');
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl p-6 max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <UserPlus className="w-4 h-4 text-primary" />
            <span>{isEdit ? 'Editar personal' : 'Nuevo personal'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEdit
              ? 'Actualice los datos operativos, el turno asignado o habilite el acceso al sistema.'
              : 'Registre un nuevo integrante del equipo. Las cuentas con acceso inician sesión con usuario y contraseña sin correo electrónico.'}
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="personal-nombre"
              className="block text-xs font-semibold text-foreground"
            >
              Nombre completo
            </label>
            <Input
              id="personal-nombre"
              type="text"
              required
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              placeholder="Ej.: Laura Gómez"
              className="h-9 rounded-xl text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="personal-rol"
                className="block text-xs font-semibold text-foreground"
              >
                Puesto / Rol
              </label>
              <div className="relative">
                <select
                  id="personal-rol"
                  value={rol}
                  disabled={isSelf}
                  onChange={(e) => handleRoleChange(e.target.value as RolUsuario)}
                  className="w-full h-9 appearance-none rounded-xl border border-input bg-background dark:bg-input/30 pl-3 pr-8 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-60 cursor-pointer"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-popover text-popover-foreground"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
              {isSelf && (
                <p className="text-[11px] text-muted-foreground">
                  No puede modificar su propio rol de Administrador.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="personal-turno"
                className="block text-xs font-semibold text-foreground"
              >
                Turno laboral
              </label>
              <div className="relative">
                <select
                  id="personal-turno"
                  value={turno}
                  onChange={(e) => setTurno(e.target.value as TurnoLaboral)}
                  className="w-full h-9 appearance-none rounded-xl border border-input bg-background dark:bg-input/30 pl-3 pr-8 text-xs text-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 cursor-pointer"
                >
                  {WORK_SHIFTS.map((shift) => (
                    <option
                      key={shift.id}
                      value={shift.nombre}
                      className="bg-popover text-popover-foreground"
                    >
                      {formatShiftOptionLabel(shift)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="personal-dni"
                className="block text-xs font-semibold text-foreground"
              >
                DNI <span className="font-normal text-muted-foreground">(opcional)</span>
              </label>
              <Input
                id="personal-dni"
                type="text"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                placeholder="Ej.: 35.123.456"
                className="h-9 rounded-xl text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="personal-telefono"
                className="block text-xs font-semibold text-foreground"
              >
                Teléfono <span className="font-normal text-muted-foreground">(opcional)</span>
              </label>
              <Input
                id="personal-telefono"
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej.: +54 9 11 5555-1234"
                className="h-9 rounded-xl text-xs font-mono"
              />
            </div>
          </div>

          {/* System access section */}
          <div className="rounded-xl border border-border bg-muted/35 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <KeyRound className="w-3.5 h-3.5 text-primary" />
                <span>Acceso al sistema</span>
              </div>
            </div>

            {!isEdit && rol === 'MUCAMA' && (
              <label className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={tieneAcceso}
                  onChange={(e) => setTieneAcceso(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
                />
                <span>
                  <span className="font-semibold">Habilitar acceso al sistema</span>
                  <span className="block text-[11px] text-muted-foreground mt-0.5">
                    Si permanece desmarcado, la mucama podrá asignarse en Limpieza sin credenciales de inicio de sesión.
                  </span>
                </span>
              </label>
            )}

            {canEnableAccessOnEdit && (
              <label className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={habilitarAcceso}
                  disabled={rol !== 'MUCAMA'}
                  onChange={(e) => setHabilitarAcceso(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
                />
                <span>
                  <span className="font-semibold">Habilitar acceso al sistema</span>
                  <span className="block text-[11px] text-muted-foreground mt-0.5">
                    Asigne un nombre de usuario y una contraseña inicial para que pueda iniciar sesión.
                  </span>
                </span>
              </label>
            )}

            {isEdit && empleado && empleado.tieneAcceso && (
              <p className="text-[11px] text-muted-foreground">
                {empleado.username ? (
                  <>
                    Usuario asignado:{' '}
                    <span className="font-mono font-semibold text-foreground">
                      {empleado.username}
                    </span>
                    . Para modificar la clave utilice la acción &quot;Cambiar contraseña&quot;.
                  </>
                ) : (
                  <>
                    Esta cuenta utiliza acceso por correo electrónico. Para modificar la clave utilice &quot;Cambiar contraseña&quot;.
                  </>
                )}
              </p>
            )}

            {(showCreateAccessFields || showEditAccessFields) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label
                    htmlFor="personal-username"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Usuario
                  </label>
                  <Input
                    id="personal-username"
                    type="text"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ej.: laura.rec"
                    className="h-9 rounded-xl text-xs font-mono bg-background"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    3 a 32 caracteres: minúsculas, números, &quot;.&quot;, &quot;_&quot; o &quot;-&quot;.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="personal-password"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Contraseña inicial
                  </label>
                  <div className="relative">
                    <Input
                      id="personal-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="h-9 rounded-xl text-xs bg-background pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="-mx-6 -mb-6 mt-2 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {isPending
                ? 'Guardando...'
                : isEdit
                ? 'Guardar cambios'
                : 'Crear personal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
