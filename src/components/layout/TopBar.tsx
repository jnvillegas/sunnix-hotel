'use client';

import { useState, useEffect } from 'react';
import { Search, Calendar, Clock, Bell, ChevronDown } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface TopBarProps {
  usuarioNombre?: string;
  usuarioRol?: string;
  searchPlaceholder?: string;
}

export function TopBar({
  usuarioNombre = 'María Gómez',
  usuarioRol = 'Administradora',
  searchPlaceholder = 'Buscar habitación...',
}: TopBarProps) {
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

  return (
    <header className="h-16 bg-sidebar/95 backdrop-blur-md border-b border-sidebar-border px-6 flex items-center justify-between sticky top-0 z-30 transition-colors">
      {/* Left: Omnibox Search Bar */}
      <div className="relative w-72 sm:w-80">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          placeholder={searchPlaceholder}
          className="w-full bg-secondary/70 border-border rounded-xl pl-10 pr-4 h-9 text-xs text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {/* Right Controls: Date, Clock, Theme, Notifications & User Capsule */}
      <div className="flex items-center gap-3 sm:gap-4">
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

        {/* Notifications Bell */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="relative rounded-xl cursor-pointer"
          title="Notificaciones del hotel"
          aria-label="Notificaciones del hotel"
        >
          <Bell className="size-4" />
          <span className="w-2 h-2 rounded-full bg-destructive absolute top-1.5 right-1.5 ring-2 ring-sidebar" />
        </Button>

        {/* User Capsule */}
        <div className="flex items-center gap-3 pl-3 border-l border-sidebar-border">
          <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center text-sm shadow-sm">
            {inicialAvatar}
          </div>
          <div className="hidden sm:block text-left leading-tight">
            <p className="text-xs font-bold text-foreground tracking-tight">{usuarioNombre}</p>
            <p className="text-[11px] text-muted-foreground font-mono">{usuarioRol}</p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
        </div>
      </div>
    </header>
  );
}
