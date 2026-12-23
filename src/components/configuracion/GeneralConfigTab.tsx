'use client';

import React from 'react';
import type { HotelGeneralConfig } from '@/types';
import { Building2, Mail, Phone, MapPin, Receipt, Coins, BedDouble } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface GeneralConfigTabProps {
  config: HotelGeneralConfig;
  onChange: (updated: Partial<HotelGeneralConfig>) => void;
}

export function GeneralConfigTab({ config, onChange }: GeneralConfigTabProps) {
  return (
    <Card className="p-0 gap-0 shadow-sm">
      <CardHeader className="p-6 pb-4 border-b border-border">
        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
          <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>Información general y fiscal del establecimiento</span>
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Datos de cabecera utilizados en tickets de caja, comandas de bar y reportes oficiales.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Nombre Comercial */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Nombre comercial del hotel
            </label>
            <Input
              type="text"
              value={config.nombreHotel}
              onChange={(e) => onChange({ nombreHotel: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs"
            />
          </div>

          {/* Razón Social */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Razón social (Sociedad / Titular)
            </label>
            <Input
              type="text"
              value={config.razonSocial}
              onChange={(e) => onChange({ razonSocial: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs"
            />
          </div>

          {/* CUIT / Identificación Fiscal */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-muted-foreground" />
              <span>CUIT / Identificación fiscal</span>
            </label>
            <Input
              type="text"
              value={config.cuit}
              onChange={(e) => onChange({ cuit: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs font-mono"
            />
          </div>

          {/* Dirección */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Dirección física</span>
            </label>
            <Input
              type="text"
              value={config.direccion}
              onChange={(e) => onChange({ direccion: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs"
            />
          </div>

          {/* Teléfono / WhatsApp */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Teléfono / Centralita de recepción</span>
            </label>
            <Input
              type="text"
              value={config.telefono}
              onChange={(e) => onChange({ telefono: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs"
            />
          </div>

          {/* Email Administración */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Email administrativo</span>
            </label>
            <Input
              type="email"
              value={config.email}
              onChange={(e) => onChange({ email: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs"
            />
          </div>

          {/* Moneda */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Moneda de facturación</span>
            </label>
            <Input
              type="text"
              value={config.moneda}
              onChange={(e) => onChange({ moneda: e.target.value })}
              className="h-9 bg-background px-3.5 text-xs font-mono"
            />
          </div>

          {/* Capacidad Suites */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <BedDouble className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Capacidad total de suites operativas</span>
            </label>
            <Input
              type="number"
              min="1"
              value={config.capacidadSuites}
              onChange={(e) => onChange({ capacidadSuites: parseInt(e.target.value, 10) || 1 })}
              className="h-9 bg-background px-3.5 text-xs font-mono"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
