'use client';

import { useEffect, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BedDouble,
  Calendar,
  Wallet,
  ArrowUpDown,
  Sparkles,
  Users,
  BarChart3,
  Settings,
  ShieldCheck,
  LogOut,
  X,
  type LucideIcon,
} from 'lucide-react';
import { SunnixLogo } from './SunnixLogo';
import { logoutAction } from '@/actions/auth';
import type { RolUsuario } from '@/types';

interface SidebarProps {
  usuarioRol: RolUsuario;
}

interface MobileSidebarProps {
  usuarioRol: RolUsuario;
  open: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  active: boolean;
  allowedRoles: RolUsuario[];
}

function SidebarContent({
  usuarioRol,
  onNavigate,
  onClose,
}: {
  usuarioRol: RolUsuario;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await logoutAction();
    });
  };

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      active: pathname === '/dashboard',
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    },
    {
      label: 'Habitaciones',
      href: '/dashboard/habitaciones',
      icon: BedDouble,
      active: pathname.startsWith('/dashboard/habitaciones'),
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    },
    {
      label: 'Turnos y reservas',
      href: '/dashboard/turnos',
      icon: Calendar,
      active: pathname.startsWith('/dashboard/turnos'),
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    },
    {
      label: 'Caja por turno',
      href: '/dashboard/caja',
      icon: Wallet,
      active: pathname.startsWith('/dashboard/caja') || pathname.startsWith('/caja'),
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    },
    {
      label: 'Ingresos y egresos',
      href: '/dashboard/ingresos-egresos',
      icon: ArrowUpDown,
      active: pathname.startsWith('/dashboard/ingresos-egresos'),
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'],
    },
    {
      label: 'Limpieza',
      href: '/dashboard/limpieza',
      icon: Sparkles,
      active: pathname.startsWith('/dashboard/limpieza'),
      allowedRoles: ['ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA'],
    },
    {
      label: 'Info. Personal',
      href: '/dashboard/personal',
      icon: Users,
      active: pathname.startsWith('/dashboard/personal'),
      allowedRoles: ['ADMIN', 'SUPERVISOR'],
    },
    {
      label: 'Reportes',
      href: '/dashboard/reportes',
      icon: BarChart3,
      active: pathname.startsWith('/dashboard/reportes'),
      allowedRoles: ['ADMIN'],
    },
    {
      label: 'Auditoría',
      href: '/dashboard/auditoria',
      icon: ShieldCheck,
      active: pathname.startsWith('/dashboard/auditoria'),
      allowedRoles: ['ADMIN'],
    },
    {
      label: 'Configuración',
      href: '/dashboard/configuracion',
      icon: Settings,
      active: pathname.startsWith('/dashboard/configuracion'),
      allowedRoles: ['ADMIN'],
    },
  ];

  const visibleItems = navItems.filter((item) =>
    item.allowedRoles.includes(usuarioRol)
  );

  const homeHref = usuarioRol === 'MUCAMA' ? '/dashboard/limpieza' : '/dashboard';

  return (
    <>
      {/* Top: Logo & Nav List */}
      <div className="space-y-7">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-1">
          <Link href={homeHref} onClick={onNavigate} className="block">
            <SunnixLogo size="md" />
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú"
              className="lg:hidden shrink-0 size-8 rounded-lg text-muted-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1.5 font-sans">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.active;

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onNavigate}
                className={`group flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold shadow-sm'
                    : 'text-muted-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-sidebar-primary-foreground'
                      : 'text-muted-foreground group-hover:text-sidebar-accent-foreground'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Logout Button */}
      <div className="pt-4 border-t border-sidebar-border">
        <button
          type="button"
          onClick={handleLogout}
          disabled={isPending}
          className="group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-muted-foreground group-hover:text-destructive" />
          <span>{isPending ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
        </button>
      </div>
    </>
  );
}

export function Sidebar({ usuarioRol }: SidebarProps) {
  return (
    <aside className="hidden lg:flex w-64 shrink-0 bg-sidebar text-sidebar-foreground h-dvh sticky top-0 flex-col justify-between p-5 border-r border-sidebar-border z-40 select-none transition-colors overflow-y-auto">
      <SidebarContent usuarioRol={usuarioRol} />
    </aside>
  );
}

export function MobileSidebar({ usuarioRol, open, onClose }: MobileSidebarProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Cerrar menú"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-pointer"
      />

      {/* Drawer panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        className="relative z-10 w-64 max-w-[85vw] h-dvh bg-sidebar text-sidebar-foreground flex flex-col justify-between p-5 border-r border-sidebar-border shadow-xl select-none overflow-y-auto"
      >
        <SidebarContent
          usuarioRol={usuarioRol}
          onNavigate={onClose}
          onClose={onClose}
        />
      </aside>
    </div>
  );
}
