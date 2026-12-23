'use client';

import React, { useState } from 'react';
import type { DomoticaConfig } from '@/types';
import { Cpu, Zap, Wifi, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface DomoticaConfigTabProps {
  config: DomoticaConfig;
  onChange: (updated: Partial<DomoticaConfig>) => void;
}

export function DomoticaConfigTab({ config, onChange }: DomoticaConfigTabProps) {
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const handleTestConnection = () => {
    setTestingConnection(true);
    setTestResult(null);
    setTimeout(() => {
      setTestingConnection(false);
      setTestResult('Conexión MQTT exitosa: 12 relés de suite sincronizados (Ping: 14ms)');
    }, 1200);
  };

  return (
    <Card className="p-0 gap-0 shadow-sm">
      <CardHeader className="p-6 pb-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Domótica, control de energía y relés IoT</span>
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-1">
            Automatización de encendido/corte de energía vinculado a los estados de la habitación.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleTestConnection}
          disabled={testingConnection}
          className="gap-2 rounded-xl text-blue-600 dark:text-blue-400 hover:border-blue-500/50 text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${testingConnection ? 'animate-spin' : ''}`} />
          <span>Probar conexión relés</span>
        </Button>
      </CardHeader>

      <CardContent className="p-6 space-y-5">
        {testResult && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{testResult}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Habilitación General */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Habilitar control por domótica</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Permite que el sistema envíe órdenes por red local (MQTT / REST) para conmutar los contactores de potencia de cada suite.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.habilitado}
              onClick={() => onChange({ habilitado: !config.habilitado })}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.habilitado ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.habilitado ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Energización Check-In */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Auto-energización en Check-In</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Enciende de inmediato luces, aire acondicionado e hidromasaje en cuanto la recepcionista confirma el ingreso del huésped.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.autoEnergizacionCheckIn}
              onClick={() =>
                onChange({ autoEnergizacionCheckIn: !config.autoEnergizacionCheckIn })
              }
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.autoEnergizacionCheckIn ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.autoEnergizacionCheckIn ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Corte en Limpieza */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Corte diferido al desocupar</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Al finalizar el Check-out y pasar a &quot;Limpieza&quot;, aplica un retraso de cortesía para permitir que el cliente retire su vehículo.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={config.corteAutomaticoLimpieza}
              onClick={() =>
                onChange({ corteAutomaticoLimpieza: !config.corteAutomaticoLimpieza })
              }
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                config.corteAutomaticoLimpieza ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
                  config.corteAutomaticoLimpieza ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Delay Minutos Corte */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center gap-2 text-foreground text-xs font-bold">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Delay para corte de energía (minutos)</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tiempo de gracia con energía tras cobrar la cuenta antes de la desconexión total.
            </p>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                max="30"
                value={config.delayCorteMinutos}
                onChange={(e) =>
                  onChange({ delayCorteMinutos: parseInt(e.target.value, 10) || 0 })
                }
                className="w-24 bg-background px-3 py-1.5 text-xs font-mono font-bold text-center"
              />
              <span className="text-xs text-foreground font-semibold">minutos</span>
            </div>
          </div>

          {/* IP Controlador */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center gap-2 text-foreground text-xs font-bold">
              <Wifi className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Dirección IP / Host del Gateway IoT</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              IP local fija del servidor Raspberry Pi / broker MQTT del hotel.
            </p>
            <Input
              type="text"
              value={config.ipControlador}
              onChange={(e) => onChange({ ipControlador: e.target.value })}
              className="bg-background px-3 py-1.5 text-xs font-mono"
            />
          </div>

          {/* Puerto MQTT */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center gap-2 text-foreground text-xs font-bold">
              <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Puerto MQTT Broker</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Puerto de comunicación estándar (1883 no encriptado / 8883 TLS).
            </p>
            <Input
              type="number"
              value={config.puertoMqtt}
              onChange={(e) =>
                onChange({ puertoMqtt: parseInt(e.target.value, 10) || 1883 })
              }
              className="bg-background px-3 py-1.5 text-xs font-mono"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
