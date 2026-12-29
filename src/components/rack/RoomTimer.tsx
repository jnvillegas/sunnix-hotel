'use client';

import { useEffect, useState, useRef } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface RoomTimerProps {
  fechaVencimiento: string;
  nowMs?: number | null;
  warningMinutes?: number;
  onWarning?: () => void;
  className?: string;
}

export function RoomTimer({
  fechaVencimiento,
  nowMs,
  warningMinutes = 15,
  onWarning,
  className = '',
}: RoomTimerProps) {
  const usesExternalClock = nowMs !== undefined;
  const [localNowMs, setLocalNowMs] = useState<number | null>(null);

  const hasFiredWarning = useRef<boolean>(false);
  const onWarningRef = useRef(onWarning);

  useEffect(() => {
    onWarningRef.current = onWarning;
  }, [onWarning]);

  useEffect(() => {
    hasFiredWarning.current = false;
  }, [fechaVencimiento]);

  useEffect(() => {
    if (usesExternalClock) return;

    const initialTimer = setTimeout(() => {
      setLocalNowMs(Date.now());
    }, 0);

    const interval = setInterval(() => {
      setLocalNowMs(Date.now());
    }, 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [usesExternalClock]);

  const effectiveNowMs = usesExternalClock ? nowMs : localNowMs;
  const timeLeft =
    effectiveNowMs !== null
      ? calculateTime(fechaVencimiento, effectiveNowMs, warningMinutes)
      : null;

  useEffect(() => {
    if (timeLeft?.isWarning && !hasFiredWarning.current) {
      hasFiredWarning.current = true;
      onWarningRef.current?.();
    }
  }, [timeLeft?.isWarning]);

  if (!timeLeft) {
    return (
      <div
        className={`flex items-center gap-1 text-xs font-mono font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border ${className}`}
      >
        <Clock className="w-3 h-3 text-muted-foreground shrink-0" />
        <span>--:--:--</span>
      </div>
    );
  }

  if (timeLeft.isOvertime) {
    return (
      <div
        className={`flex items-center gap-1 text-xs font-mono font-bold text-red-700 dark:text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/30 animate-pulse ${className}`}
      >
        <AlertTriangle className="w-3 h-3 text-red-600 dark:text-red-400 shrink-0" />
        <span>+{timeLeft.formatted}</span>
      </div>
    );
  }

  if (timeLeft.isWarning) {
    return (
      <div
        className={`flex items-center gap-1 text-xs font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 animate-pulse ${className}`}
      >
        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>{timeLeft.formatted}</span>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-1 text-xs font-mono font-medium text-foreground bg-muted px-2 py-0.5 rounded border border-border ${className}`}
    >
      <Clock className="w-3 h-3 text-muted-foreground shrink-0" />
      <span>{timeLeft.formatted}</span>
    </div>
  );
}

function calculateTime(targetDateIso: string, nowMs: number, warningMinutes: number) {
  const target = new Date(targetDateIso).getTime();
  const diffMs = target - nowMs;

  if (diffMs <= 0) {
    // Tiempo extra (conteo positivo)
    const overdueMs = Math.abs(diffMs);
    const totalSecs = Math.floor(overdueMs / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;

    const formatted = `${hours > 0 ? String(hours).padStart(2, '0') + ':' : ''}${String(
      minutes
    ).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    return {
      diffMs,
      formatted,
      isOvertime: true,
      isWarning: false,
    };
  }

  // Cuenta regresiva estándar
  const totalSecs = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  const seconds = totalSecs % 60;

  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
    2,
    '0'
  )}:${String(seconds).padStart(2, '0')}`;

  // Alerta cuando falten warningMinutes minutos o menos (0 deshabilita la alerta)
  const isWarning = warningMinutes > 0 && totalSecs <= warningMinutes * 60;

  return {
    diffMs,
    formatted,
    isOvertime: false,
    isWarning,
  };
}
