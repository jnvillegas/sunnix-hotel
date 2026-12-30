'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  Clock,
  Cpu,
  DollarSign,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export type TabKey = 'general' | 'operacion' | 'tarifas' | 'kiosco' | 'seguridad' | 'domotica';

interface ConfiguracionTabsProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}

export function ConfiguracionTabs({ activeTab, onTabChange }: ConfiguracionTabsProps) {
  const tabs = [
    { id: 'general' as TabKey, label: 'General & Hotel', icon: Building2 },
    { id: 'operacion' as TabKey, label: 'Operación & Tiempos', icon: Clock },
    { id: 'tarifas' as TabKey, label: 'Motor de Tarifas', icon: DollarSign },
    { id: 'kiosco' as TabKey, label: 'Kiosco / Consumos', icon: ShoppingBag },
    { id: 'seguridad' as TabKey, label: 'Caja & Seguridad', icon: ShieldCheck },
    { id: 'domotica' as TabKey, label: 'Domótica & Relés IoT', icon: Cpu },
  ];

  return (
    <div className="space-y-3">
      <Tabs value={activeTab} onValueChange={(value) => onTabChange(value as TabKey)}>
        <TabsList className="h-auto w-full justify-start gap-1.5 overflow-x-auto bg-muted/60 p-1.5 rounded-xl border border-border scrollbar-none">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="flex-none gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground dark:data-active:border-transparent"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <Link
        href="/dashboard/personal"
        className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs transition-colors hover:border-primary/40 hover:bg-muted/40"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-foreground">
              Gestionar personal y credenciales de acceso
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              Alta, edición, asignación de turnos y restablecimiento de contraseñas sin correo electrónico.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
          <span>Ir a Personal</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </Link>
    </div>
  );
}
