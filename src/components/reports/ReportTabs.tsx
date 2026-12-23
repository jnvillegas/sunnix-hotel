'use client';

import React from 'react';
import {
  BarChart3,
  BedDouble,
  DollarSign,
  Sparkles,
  Users,
  Package,
  TrendingUp,
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ReportTabsProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
}

export function ReportTabs({ activeTab, onSelectTab }: ReportTabsProps) {
  const tabs = [
    { id: 'resumen', label: 'Resumen general', icon: BarChart3 },
    { id: 'habitaciones', label: 'Habitaciones', icon: BedDouble },
    { id: 'caja', label: 'Caja y recaudación', icon: DollarSign },
    { id: 'limpieza', label: 'Limpieza', icon: Sparkles },
    { id: 'personal', label: 'Personal', icon: Users },
    { id: 'insumos', label: 'Insumos', icon: Package },
    { id: 'rentabilidad', label: 'Rentabilidad', icon: TrendingUp },
  ];

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onSelectTab(String(value))}
      className="w-full"
    >
      <TabsList className="h-auto w-full justify-start gap-1.5 overflow-x-auto bg-transparent p-0 pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="flex-none shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/70 data-active:bg-primary data-active:text-primary-foreground data-active:border-primary data-active:shadow-sm dark:data-active:bg-primary dark:data-active:text-primary-foreground dark:data-active:border-primary cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
