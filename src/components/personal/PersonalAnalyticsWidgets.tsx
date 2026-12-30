'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import type { PersonalPorCargoItem } from '@/types';

interface PersonalAnalyticsWidgetsProps {
  personalPorCargo: PersonalPorCargoItem[];
}

export function PersonalAnalyticsWidgets({
  personalPorCargo,
}: PersonalAnalyticsWidgetsProps) {
  const totalPersonal = personalPorCargo.reduce((acc, c) => acc + c.cantidad, 0);
  const donutSlices = personalPorCargo.reduce<{
    slices: Array<{ d: string; color: string; item: PersonalPorCargoItem }>;
    accumulatedAngle: number;
  }>(
    (acc, item) => {
      const angle = totalPersonal > 0 ? (item.cantidad / totalPersonal) * 360 : 0;
      const startAngle = acc.accumulatedAngle;
      const endAngle = startAngle + angle;

      const startRad = (startAngle - 90) * (Math.PI / 180);
      const endRad = (endAngle - 90) * (Math.PI / 180);

      const x1 = 60 + 44 * Math.cos(startRad);
      const y1 = 60 + 44 * Math.sin(startRad);
      const x2 = 60 + 44 * Math.cos(endRad);
      const y2 = 60 + 44 * Math.sin(endRad);

      const largeArc = angle > 180 ? 1 : 0;
      const d = `M ${x1} ${y1} A 44 44 0 ${largeArc} 1 ${x2} ${y2}`;

      acc.slices.push({ d, color: item.color, item });
      acc.accumulatedAngle = endAngle;
      return acc;
    },
    { slices: [], accumulatedAngle: 0 }
  ).slices;

  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Personal por cargo */}
      <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between gap-0 ring-0">
        <h4 className="text-sm font-bold text-foreground tracking-tight">
          Personal por cargo
        </h4>

        <div className="flex items-center justify-between gap-4 py-3">
          {/* SVG Donut */}
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
              {donutSlices.map((slice, i) => (
                <path
                  key={i}
                  d={slice.d}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="16"
                  strokeLinecap="butt"
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-base font-extrabold text-foreground">
                {totalPersonal}
              </span>
              <span className="text-[9px] uppercase font-semibold text-muted-foreground">
                TOTAL
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="space-y-2 flex-1 text-xs">
            {personalPorCargo.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-foreground/85 truncate max-w-[140px]">
                    {item.cargo}
                  </span>
                </div>
                <span className="font-mono text-muted-foreground font-medium">
                  {item.cantidad} ({item.porcentaje}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
