'use client';

import React from 'react';
import { Building2, Clock, DollarSign, ShieldCheck, Cpu, ShoppingBag } from 'lucide-react';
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
  );
}
