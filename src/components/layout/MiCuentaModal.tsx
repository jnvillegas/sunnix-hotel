'use client';

import { useState, useTransition } from 'react';
import { KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cambiarMiPasswordAction } from '@/actions/auth';

interface MiCuentaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usuarioNombre: string;
  usuarioEmail?: string | null;
  usuarioRol: string;
}

export function MiCuentaModal({
  open,
  onOpenChange,
  usuarioNombre,
  usuarioEmail,
  usuarioRol,
}: MiCuentaModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const resetForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!currentPassword) {
      setErrorMessage('Ingrese su contraseña actual.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword.length > 128) {
      setErrorMessage('La nueva contraseña no puede superar los 128 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Las contraseñas nuevas no coinciden.');
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMessage('La nueva contraseña debe ser diferente a la actual.');
      return;
    }

    startTransition(async () => {
      const result = await cambiarMiPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage('Contraseña actualizada correctamente.');
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-primary" />
            <span>Mi cuenta</span>
          </DialogTitle>
          <DialogDescription>
            Datos de tu sesión actual y cambio de contraseña.
          </DialogDescription>
        </DialogHeader>

        {/* Read-only account details */}
        <div className="rounded-lg border border-border bg-secondary/40 p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Nombre</span>
            <span className="font-medium text-foreground truncate text-right">
              {usuarioNombre}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Correo</span>
            <span className="font-mono text-foreground truncate text-right">
              {usuarioEmail || 'No disponible'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Rol</span>
            <Badge variant="secondary">{usuarioRol}</Badge>
          </div>
        </div>

        {/* Password change form */}
        <form onSubmit={handleSubmit} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label
              htmlFor="mi-cuenta-current-password"
              className="text-xs font-medium text-foreground block"
            >
              Contraseña actual
            </label>
            <Input
              id="mi-cuenta-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={isPending}
              required
              className="h-9"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mi-cuenta-new-password"
              className="text-xs font-medium text-foreground block"
            >
              Nueva contraseña
            </label>
            <Input
              id="mi-cuenta-new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isPending}
              minLength={8}
              maxLength={128}
              required
              className="h-9"
            />
            <p className="text-[11px] text-muted-foreground">
              Mínimo 8 caracteres.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mi-cuenta-confirm-password"
              className="text-xs font-medium text-foreground block"
            >
              Confirmar nueva contraseña
            </label>
            <Input
              id="mi-cuenta-confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isPending}
              minLength={8}
              maxLength={128}
              required
              className="h-9"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cerrar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Guardando...' : 'Actualizar contraseña'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
