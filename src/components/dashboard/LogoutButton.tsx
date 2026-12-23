'use client';

import { useTransition } from 'react';
import { logoutAction } from '@/actions/auth';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LogoutButton() {
  const [isPending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await logoutAction();
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleLogout}
      disabled={isPending}
      title="Cerrar Sesión Operativa"
      className="gap-1.5 font-mono text-xs text-muted-foreground hover:text-red-700 dark:hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 cursor-pointer"
    >
      <LogOut className="w-3.5 h-3.5" />
      <span>{isPending ? 'Saliendo...' : 'Salir'}</span>
    </Button>
  );
}
