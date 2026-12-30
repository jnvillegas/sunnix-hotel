'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Menu } from '@base-ui/react/menu';
import {
  Search,
  Calendar,
  Clock,
  ChevronDown,
  Wallet,
  Users,
  Settings,
  User,
  LogOut,
  Menu as MenuIcon,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { NotificationsPopover } from '@/components/layout/NotificationsPopover';
import { MiCuentaModal } from '@/components/layout/MiCuentaModal';
import { Input } from '@/components/ui/input';
import { logoutAction } from '@/actions/auth';
import type { NotificacionOperativa } from '@/actions/notificaciones';
import type { RolUsuario, TurnoCaja } from '@/types';

interface TopBarProps {
  usuarioNombre?: string;
  usuarioEmail?: string | null;
  usuarioRol?: string;
  rolCode?: RolUsuario;
  searchPlaceholder?: string;
  cajaAbierta?: boolean;
  cajaTurno?: TurnoCaja | null;
  cajaApertura?: string | null;
  notificaciones?: NotificacionOperativa[];
  notificationsSlot?: React.ReactNode;
  onOpenMobileMenu?: () => void;
}

const TURNO_LABEL: Record<TurnoCaja, string> = {
  MANANA: 'Turno Mañana',
  TARDE: 'Turno Tarde',
  NOCHE: 'Turno Noche',
};

export function TopBar({
  usuarioNombre = 'Operador',
  usuarioEmail = null,
  usuarioRol = 'Recepcionista',
  rolCode,
  searchPlaceholder = 'Buscar habitación...',
  cajaAbierta = false,
  cajaTurno = null,
  cajaApertura = null,
  notificaciones = [],
  notificationsSlot,
  onOpenMobileMenu,
}: TopBarProps) {
  const router = useRouter();
  const [isLoggingOut, startLogoutTransition] = useTransition();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState({
    fecha: '',
    hora: '',
  });

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();

      // Formato: Jueves 26 de septiembre
      const diaSemana = now.toLocaleDateString('es-AR', { weekday: 'long' });
      const diaNum = now.getDate();
      const mes = now.toLocaleDateString('es-AR', { month: 'long' });
      const fechaCap = diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1);

      // Formato: 16:45
      const horaStr = now.toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const nextFecha = `${fechaCap} ${diaNum} de ${mes}`;

      setCurrentDateTime((prev) =>
        prev.fecha === nextFecha && prev.hora === horaStr
          ? prev
          : { fecha: nextFecha, hora: horaStr }
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 15000);
    return () => clearInterval(interval);
  }, []);

  const inicialAvatar = usuarioNombre ? usuarioNombre.charAt(0).toUpperCase() : 'M';

  const horaApertura = cajaApertura
    ? new Date(cajaApertura).toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const handleLogout = () => {
    startLogoutTransition(async () => {
      await logoutAction();
    });
  };

  return (
    <header className="h-16 bg-sidebar/95 backdrop-blur-md border-b border-sidebar-border px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30 transition-colors">
      {/* Left: Mobile Menu Trigger & Omnibox Search Bar */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú"
            className="lg:hidden shrink-0 size-9 rounded-xl border border-border bg-secondary/70 hover:bg-accent flex items-center justify-center text-foreground transition-colors cursor-pointer"
          >
            <MenuIcon className="w-4 h-4" />
          </button>
        )}

        <div className="relative flex-1 min-w-0 max-w-xs">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            placeholder={searchPlaceholder}
            className="w-full bg-secondary/70 border-border rounded-xl pl-10 pr-4 h-9 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Right Controls: Date, Clock, Theme, Notifications & User Capsule */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Date & Time Capsule */}
        <div className="hidden md:flex items-center gap-2.5 text-xs font-mono text-muted-foreground">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/70 border border-border">
            <Calendar className="w-3.5 h-3.5 text-primary" />
            <span className="capitalize text-foreground">{currentDateTime.fecha || 'Hoy'}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/70 border border-border">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="font-bold text-foreground">{currentDateTime.hora || '--:--'}</span>
          </div>
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications Popover */}
        {rolCode !== 'MUCAMA' &&
          (notificationsSlot ?? (
            <NotificationsPopover initialNotifications={notificaciones} />
          ))}

        {/* User Capsule Dropdown */}
        <Menu.Root>
          <Menu.Trigger
            aria-label="Menú de usuario"
            className="group flex items-center gap-3 pl-2 sm:pl-3 pr-1 sm:pr-2 py-1.5 rounded-xl border-l border-sidebar-border hover:bg-secondary/70 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center text-sm shadow-sm">
              {inicialAvatar}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold text-foreground tracking-tight">{usuarioNombre}</p>
              <p className="text-[11px] text-muted-foreground font-mono">{usuarioRol}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block transition-transform duration-150 group-data-[popup-open]:rotate-180" />
          </Menu.Trigger>

          <Menu.Portal>
            <Menu.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
              <Menu.Popup className="w-64 rounded-xl bg-popover text-popover-foreground border border-border shadow-lg p-1.5 outline-none data-[starting-style]:opacity-0 data-[starting-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:scale-95 transition-all duration-100">
                {/* User & Shift Summary */}
                <div className="px-2.5 py-2 space-y-1.5">
                  <div>
                    <p className="text-xs font-bold text-foreground truncate">{usuarioNombre}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">{usuarioRol}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        cajaAbierta ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span className="truncate">
                      {cajaAbierta
                        ? `Caja abierta${cajaTurno ? ` · ${TURNO_LABEL[cajaTurno]}` : ''}${
                            horaApertura ? ` (${horaApertura})` : ''
                          }`
                        : 'Sin caja activa'}
                    </span>
                  </div>
                </div>

                <Menu.Separator className="my-1 h-px bg-border" />

                {rolCode !== 'MUCAMA' && (
                  <Menu.Item
                    onClick={() => router.push('/dashboard/caja')}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground cursor-pointer outline-none"
                  >
                    <Wallet className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Caja por turno</span>
                  </Menu.Item>
                )}

                {(rolCode === 'ADMIN' ||
                  rolCode === 'SUPERVISOR' ||
                  rolCode === 'RECEPCIONISTA') && (
                  <Menu.Item
                    onClick={() => router.push('/dashboard/personal')}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground cursor-pointer outline-none"
                  >
                    <Users className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Info. Personal</span>
                  </Menu.Item>
                )}

                {rolCode === 'ADMIN' && (
                  <Menu.Item
                    onClick={() => router.push('/dashboard/configuracion')}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground cursor-pointer outline-none"
                  >
                    <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Configuración</span>
                  </Menu.Item>
                )}

                <Menu.Item
                  onClick={() => setAccountModalOpen(true)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground cursor-pointer outline-none"
                >
                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Mi cuenta</span>
                </Menu.Item>

                <Menu.Separator className="my-1 h-px bg-border" />

                <Menu.Item
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-destructive hover:bg-destructive/10 data-[highlighted]:bg-destructive/10 cursor-pointer outline-none disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isLoggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>

        <MiCuentaModal
          open={accountModalOpen}
          onOpenChange={setAccountModalOpen}
          usuarioNombre={usuarioNombre}
          usuarioEmail={usuarioEmail}
          usuarioRol={usuarioRol}
        />
      </div>
    </header>
  );
}
