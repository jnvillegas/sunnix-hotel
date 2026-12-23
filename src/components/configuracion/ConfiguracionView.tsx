'use client';

import React, { useState, useTransition } from 'react';
import type { HotelConfiguracionData, ProductoKioskoResumen } from '@/types';
import { ConfiguracionHeroHeader } from './ConfiguracionHeroHeader';
import { ConfiguracionTabs, TabKey } from './ConfiguracionTabs';
import { GeneralConfigTab } from './GeneralConfigTab';
import { OperacionConfigTab } from './OperacionConfigTab';
import { TarifasConfigTab } from './TarifasConfigTab';
import { KioscoConfigTab } from './KioscoConfigTab';
import { SeguridadConfigTab } from './SeguridadConfigTab';
import { DomoticaConfigTab } from './DomoticaConfigTab';
import { saveConfiguracionAction, toggleFeriadoAction } from '@/actions/configuracion';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface ConfiguracionViewProps {
  initialConfig: HotelConfiguracionData;
  initialProductos?: ProductoKioskoResumen[];
}

export function ConfiguracionView({
  initialConfig,
  initialProductos = [],
}: ConfiguracionViewProps) {
  const [savedConfig, setSavedConfig] = useState<HotelConfiguracionData>(initialConfig);
  const [config, setConfig] = useState<HotelConfiguracionData>(initialConfig);
  const [activeTab, setActiveTab] = useState<TabKey>('tarifas');
  const [hasChanges, setHasChanges] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const handleUpdateGeneral = (updated: Partial<HotelConfiguracionData['general']>) => {
    setConfig((prev) => ({
      ...prev,
      general: { ...prev.general, ...updated },
    }));
    setHasChanges(true);
  };

  const handleUpdateOperacion = (updated: Partial<HotelConfiguracionData['operacion']>) => {
    setConfig((prev) => ({
      ...prev,
      operacion: { ...prev.operacion, ...updated },
    }));
    setHasChanges(true);
  };

  const handleUpdateMatrizTarifas = (updated: HotelConfiguracionData['matrizTarifas']) => {
    setConfig((prev) => ({
      ...prev,
      matrizTarifas: updated,
    }));
    setHasChanges(true);
  };

  const handleUpdateMatrizSwinger = (updated: HotelConfiguracionData['matrizSwinger']) => {
    setConfig((prev) => ({
      ...prev,
      matrizSwinger: updated,
    }));
    setHasChanges(true);
  };

  const handleToggleFeriado = (nextValue: boolean) => {
    setFeedbackMsg(null);
    startTransition(async () => {
      const res = await toggleFeriadoAction(nextValue);
      if (res.success) {
        setConfig((prev) => ({ ...prev, esFeriadoHoy: nextValue }));
        setSavedConfig((prev) => ({ ...prev, esFeriadoHoy: nextValue }));
        setFeedbackMsg({
          type: 'success',
          text: nextValue
            ? 'Modo Feriado activado. El Check-In utilizará la tarifa de Viernes, Sábado, Domingo y Feriados.'
            : 'Modo Feriado desactivado. El Check-In utilizará el esquema según el día de la semana.',
        });
      } else {
        setFeedbackMsg({
          type: 'error',
          text: res.error || 'No se pudo cambiar el Modo Feriado.',
        });
      }
    });
  };

  const handleUpdateSeguridad = (updated: Partial<HotelConfiguracionData['seguridad']>) => {
    setConfig((prev) => ({
      ...prev,
      seguridad: { ...prev.seguridad, ...updated },
    }));
    setHasChanges(true);
  };

  const handleUpdateDomotica = (updated: Partial<HotelConfiguracionData['domotica']>) => {
    setConfig((prev) => ({
      ...prev,
      domotica: { ...prev.domotica, ...updated },
    }));
    setHasChanges(true);
  };

  const handleReset = () => {
    setConfig(savedConfig);
    setHasChanges(false);
    setFeedbackMsg(null);
  };

  const handleCancelTarifas = () => {
    setConfig((prev) => ({
      ...prev,
      matrizTarifas: savedConfig.matrizTarifas,
      matrizSwinger: savedConfig.matrizSwinger,
    }));
    setHasChanges(false);
    setFeedbackMsg(null);
  };

  const persistConfiguration = async (): Promise<boolean> => {
    setFeedbackMsg(null);
    const res = await saveConfiguracionAction(config);
    if (res.success) {
      const nextSaved = res.data ?? config;
      setSavedConfig(nextSaved);
      setConfig(nextSaved);
      setFeedbackMsg({
        type: 'success',
        text: 'Configuración guardada y sincronizada correctamente en el sistema.',
      });
      setHasChanges(false);
      setTimeout(() => setFeedbackMsg(null), 4000);
      return true;
    } else {
      setFeedbackMsg({
        type: 'error',
        text: res.error || 'Ocurrió un error al guardar la configuración.',
      });
      return false;
    }
  };

  const handleSave = () => {
    startTransition(async () => {
      await persistConfiguration();
    });
  };

  const handleSaveTarifas = (): Promise<boolean> => {
    return new Promise((resolve) => {
      startTransition(async () => {
        const ok = await persistConfiguration();
        resolve(ok);
      });
    });
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <ConfiguracionHeroHeader
        onSave={handleSave}
        onReset={handleReset}
        isSaving={isPending}
        hasChanges={hasChanges}
      />

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-200 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-400'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span className="text-xs font-semibold">{feedbackMsg.text}</span>
        </div>
      )}

      {/* Tabs Selector */}
      <ConfiguracionTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Tab Panels */}
      {activeTab === 'general' && (
        <GeneralConfigTab config={config.general} onChange={handleUpdateGeneral} />
      )}

      {activeTab === 'operacion' && (
        <OperacionConfigTab config={config.operacion} onChange={handleUpdateOperacion} />
      )}

      {activeTab === 'tarifas' && (
        <TarifasConfigTab
          matrizTarifas={config.matrizTarifas}
          matrizSwinger={config.matrizSwinger}
          esFeriadoHoy={config.esFeriadoHoy}
          onChangeMatriz={handleUpdateMatrizTarifas}
          onChangeMatrizSwinger={handleUpdateMatrizSwinger}
          onSaveTarifas={handleSaveTarifas}
          onCancelTarifas={handleCancelTarifas}
          onToggleFeriado={handleToggleFeriado}
          isSaving={isPending}
          isTogglingFeriado={isPending}
        />
      )}

      {activeTab === 'kiosco' && <KioscoConfigTab initialProductos={initialProductos} />}

      {activeTab === 'seguridad' && (
        <SeguridadConfigTab config={config.seguridad} onChange={handleUpdateSeguridad} />
      )}

      {activeTab === 'domotica' && (
        <DomoticaConfigTab config={config.domotica} onChange={handleUpdateDomotica} />
      )}
    </div>
  );
}
