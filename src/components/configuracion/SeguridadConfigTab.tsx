'use client';

import React from 'react';
import type { SeguridadCajaConfig } from '@/types';
import { ShieldCheck, Lock, EyeOff, FileText, AlertTriangle, Car } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface SeguridadConfigTabProps {
  config: SeguridadCajaConfig;
  onChange: (updated: Partial<SeguridadCajaConfig>) => void;
}

export function SeguridadConfigTab({ config, onChange }: SeguridadConfigTabProps) {
  return (
    <Card className="p-0 gap-0 shadow-sm">
      <CardHeader className="p-6 pb-4 border-b border-border">
        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>Políticas de caja, seguridad y anonimato</span>
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Reglas antifraude, validación ciega de tesorería y garantías de privacidad para huéspedes.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Arqueo Ciego */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Modo Arqueo Ciego estricto</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Oculta el saldo teórico del sistema al recepcionista durante el cierre de caja. El usuario debe contar físicamente los billetes y declarar el total sin saber la diferencia previa.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.modoArqueoCiego}
              onClick={() => onChange({ modoArqueoCiego: !config.modoArqueoCiego })}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.modoArqueoCiego ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.modoArqueoCiego ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Bloqueo Sin Caja */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Bloqueo operativo sin caja abierta</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Impide realizar Check-ins, ventas de bar o cobros si el operador no inició previamente su turno con el fondo de caja inicial.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.bloqueoSesionSinCaja}
              onClick={() => onChange({ bloqueoSesionSinCaja: !config.bloqueoSesionSinCaja })}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.bloqueoSesionSinCaja ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.bloqueoSesionSinCaja ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Anonimato Estricto */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <EyeOff className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Anonimato estricto de huéspedes</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                No solicita DNI ni identidad personal al registrar Check-in. Asigna automáticamente la categoría legal de &quot;Consumidor Final&quot;.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.anonimatoHuespedEstricto}
              onClick={() => onChange({ anonimatoHuespedEstricto: !config.anonimatoHuespedEstricto })}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.anonimatoHuespedEstricto ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.anonimatoHuespedEstricto ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Patente Opcional */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <Car className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Captura vehicular opcional</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Permite registrar la patente sólo para control interno de cocheras privadas, sin obligatoriedad operativa.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.solicitarPatenteOpcional}
              onClick={() => onChange({ solicitarPatenteOpcional: !config.solicitarPatenteOpcional })}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.solicitarPatenteOpcional ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.solicitarPatenteOpcional ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Auditoría Obligatoria */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Registro de auditoría inmutable</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Guarda en la base de datos cada cancelación, anulación de comanda o descuento manual con huella del usuario y timestamp.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.auditoriaModificacionesObligatoria}
              onClick={() =>
                onChange({
                  auditoriaModificacionesObligatoria: !config.auditoriaModificacionesObligatoria,
                })
              }
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.auditoriaModificacionesObligatoria ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.auditoriaModificacionesObligatoria ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Margen Tolerancia Desvío */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
              <AlertTriangle className="w-4 h-4" />
              <span>Tolerancia de desvío de caja ($ ARS)</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Diferencia máxima permitida entre efectivo contado y teórico sin disparar alerta crítica a gerencia.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono">$</span>
              <Input
                type="number"
                min="0"
                step="500"
                value={config.margenToleranciaDesvio}
                onChange={(e) =>
                  onChange({ margenToleranciaDesvio: parseFloat(e.target.value) || 0 })
                }
                className="w-32 bg-background px-3 py-1.5 text-xs font-mono font-bold"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
