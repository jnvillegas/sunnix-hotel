'use client';

import React from 'react';
import type { OperacionTiemposConfig } from '@/types';
import { Clock, Bell, Moon, Users, Timer } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface OperacionConfigTabProps {
  config: OperacionTiemposConfig;
  onChange: (updated: Partial<OperacionTiemposConfig>) => void;
}

interface RuleToggleProps {
  enabled: boolean;
  label: string;
  onToggle: (next: boolean) => void;
}

function RuleToggle({ enabled, label, onToggle }: RuleToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={() => onToggle(!enabled)}
      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 cursor-pointer ${
        enabled ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
      }`}
    >
      <div
        className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
          enabled ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function OperacionConfigTab({ config, onChange }: OperacionConfigTabProps) {
  const toleranciaHabilitada = config.habilitarToleranciaGracia !== false;
  const alertaHabilitada = config.habilitarAlertaVencimiento !== false;
  const bloqueExtraHabilitado = config.habilitarBloqueExtra !== false;
  const inicioPernocteHabilitado = config.habilitarInicioPernocte !== false;
  const finPernocteHabilitado = config.habilitarFinPernocte !== false;

  return (
    <Card className="p-0 gap-0 shadow-sm">
      <CardHeader className="p-6 pb-4 border-b border-border">
        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>Reglas operativas de tiempo y temporizadores</span>
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Parámetros para el motor de tarifación automática, tolerancias de gracia y avisos preventivos.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Tolerancia de Gracia */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                <Timer className="w-4 h-4 shrink-0" />
                <span>Tolerancia de gracia (Grace Period)</span>
              </div>
              <RuleToggle
                enabled={toleranciaHabilitada}
                label="Habilitar tolerancia de gracia"
                onToggle={(next) => onChange({ habilitarToleranciaGracia: next })}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Minutos adicionales sin cobro tras el vencimiento del turno.
            </p>
            <div className={`flex items-center gap-2 transition-opacity ${!toleranciaHabilitada ? 'opacity-50' : ''}`}>
              <Input
                type="number"
                min="0"
                max="60"
                disabled={!toleranciaHabilitada}
                value={config.toleranciaGraciaMinutos}
                onChange={(e) =>
                  onChange({ toleranciaGraciaMinutos: parseInt(e.target.value, 10) || 0 })
                }
                className="w-24 bg-background px-3 py-1.5 text-xs font-mono font-bold text-center"
              />
              <span className="text-xs text-foreground font-semibold">minutos</span>
            </div>
          </div>

          {/* Alerta por Vencer */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-xs font-bold">
                <Bell className="w-4 h-4 shrink-0" />
                <span>Preaviso por vencer (Alerta visual)</span>
              </div>
              <RuleToggle
                enabled={alertaHabilitada}
                label="Habilitar preaviso por vencer"
                onToggle={(next) => onChange({ habilitarAlertaVencimiento: next })}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Anticipación para que el rack cambie a estado &quot;Por Vencer&quot;.
            </p>
            <div className={`flex items-center gap-2 transition-opacity ${!alertaHabilitada ? 'opacity-50' : ''}`}>
              <Input
                type="number"
                min="5"
                max="60"
                disabled={!alertaHabilitada}
                value={config.alertaVencimientoMinutos}
                onChange={(e) =>
                  onChange({ alertaVencimientoMinutos: parseInt(e.target.value, 10) || 5 })
                }
                className="w-24 bg-background px-3 py-1.5 text-xs font-mono font-bold text-center"
              />
              <span className="text-xs text-foreground font-semibold">minutos antes</span>
            </div>
          </div>

          {/* Fracción de Hora Extra */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 text-xs font-bold">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Bloque de fracción extra</span>
              </div>
              <RuleToggle
                enabled={bloqueExtraHabilitado}
                label="Habilitar bloque de fracción extra"
                onToggle={(next) => onChange({ habilitarBloqueExtra: next })}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Duración mínima computada por cada fracción de tiempo extra.
            </p>
            <div className={`flex items-center gap-2 transition-opacity ${!bloqueExtraHabilitado ? 'opacity-50' : ''}`}>
              <Input
                type="number"
                min="15"
                step="15"
                disabled={!bloqueExtraHabilitado}
                value={config.bloqueExtraMinutos}
                onChange={(e) =>
                  onChange({ bloqueExtraMinutos: parseInt(e.target.value, 10) || 30 })
                }
                className="w-24 bg-background px-3 py-1.5 text-xs font-mono font-bold text-center"
              />
              <span className="text-xs text-foreground font-semibold">minutos</span>
            </div>
          </div>

          {/* Inicio Pernocte */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 text-xs font-bold">
                <Moon className="w-4 h-4 shrink-0" />
                <span>Horario habilitado Pernocte</span>
              </div>
              <RuleToggle
                enabled={inicioPernocteHabilitado}
                label="Habilitar horario de inicio pernocte"
                onToggle={(next) => onChange({ habilitarInicioPernocte: next })}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              A partir de qué hora nocturna aplica la tarifa plana de noche.
            </p>
            <div className={`flex items-center gap-2 transition-opacity ${!inicioPernocteHabilitado ? 'opacity-50' : ''}`}>
              <Input
                type="time"
                disabled={!inicioPernocteHabilitado}
                value={config.horarioInicioPernocte}
                onChange={(e) => onChange({ horarioInicioPernocte: e.target.value })}
                className="w-auto bg-background px-3 py-1.5 text-xs font-mono font-bold"
              />
              <span className="text-xs text-muted-foreground">hs</span>
            </div>
          </div>

          {/* Salida Límite Pernocte */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 text-xs font-bold">
                <Moon className="w-4 h-4 shrink-0" />
                <span>Check-out límite Pernocte</span>
              </div>
              <RuleToggle
                enabled={finPernocteHabilitado}
                label="Habilitar check-out límite pernocte"
                onToggle={(next) => onChange({ habilitarFinPernocte: next })}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Hora tope del día siguiente para la desocupación de la suite.
            </p>
            <div className={`flex items-center gap-2 transition-opacity ${!finPernocteHabilitado ? 'opacity-50' : ''}`}>
              <Input
                type="time"
                disabled={!finPernocteHabilitado}
                value={config.horarioFinPernocte}
                onChange={(e) => onChange({ horarioFinPernocte: e.target.value })}
                className="w-auto bg-background px-3 py-1.5 text-xs font-mono font-bold"
              />
              <span className="text-xs text-muted-foreground">hs del mediodía</span>
            </div>
          </div>

          {/* Personas Adicionales */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 text-xs font-bold">
              <Users className="w-4 h-4" />
              <span>Personas extras / Tripletas</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Capacidad base (2 pax) y recargo por cada huésped extra.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">$</span>
              <Input
                type="number"
                min="0"
                step="500"
                value={config.recargoPersonaAdicional}
                onChange={(e) =>
                  onChange({ recargoPersonaAdicional: parseFloat(e.target.value) || 0 })
                }
                className="w-28 bg-background px-3 py-1.5 text-xs font-mono font-bold"
              />
              <span className="text-[11px] text-muted-foreground">/ persona</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
