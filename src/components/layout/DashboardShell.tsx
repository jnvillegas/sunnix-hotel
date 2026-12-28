'use client';

import { useState, useCallback } from 'react';
import { Sidebar, MobileSidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import type { RolUsuario, TurnoCaja } from '@/types';

interface DashboardShellProps {
  usuarioRol: RolUsuario;
  usuarioNombre: string;
  usuarioEmail?: string | null;
  usuarioRolLabel: string;
  cajaAbierta: boolean;
  cajaTurno: TurnoCaja | null;
  cajaApertura: string | null;
  notificationsSlot: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  usuarioRol,
  usuarioNombre,
  usuarioEmail,
  usuarioRolLabel,
  cajaAbierta,
  cajaTurno,
  cajaApertura,
  notificationsSlot,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuOpen(true);
  }, []);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground flex font-sans transition-colors">
      {/* Desktop sidebar */}
      <Sidebar usuarioRol={usuarioRol} />

      {/* Mobile navigation drawer */}
      <MobileSidebar
        usuarioRol={usuarioRol}
        open={mobileMenuOpen}
        onClose={handleCloseMobileMenu}
      />

      {/* Main workspace (TopBar + Content) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-dvh">
        <TopBar
          usuarioNombre={usuarioNombre}
          usuarioEmail={usuarioEmail}
          usuarioRol={usuarioRolLabel}
          rolCode={usuarioRol}
          cajaAbierta={cajaAbierta}
          cajaTurno={cajaTurno}
          cajaApertura={cajaApertura}
          notificationsSlot={notificationsSlot}
          onOpenMobileMenu={handleOpenMobileMenu}
        />

        {/* Workspace Content */}
        <main className="flex-1 p-3 sm:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
