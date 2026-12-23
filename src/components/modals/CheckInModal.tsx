'use client';

import { useState, useTransition, useMemo } from 'react';
import type {
  HabitacionCardData,
  HotelConfiguracionData,
  EsquemaTarifa,
  EsquemaTarifaSwinger,
} from '@/types';
import { checkInAction } from '@/actions/estadias';
import {
  TRAMOS_L_J,
  TRAMOS_V_D_F,
  TRAMOS_SWINGER,
  DEFAULT_MATRIZ_TARIFAS,
  DEFAULT_MATRIZ_SWINGER,
  detectEsquemaHoy,
  getEsquemaLabel,
  findTarifaCategoria,
  findTarifaSwinger,
  isSwingerCategory,
  formatDuracionMinutos,
} from '@/lib/tariffs/hotelMatrix';
import {
  Calendar,
  Car,
  Clock,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';

export interface CheckInSuccessInfo {
  duracionMinutos: number;
  montoBase: number;
  esquemaTarifa: EsquemaTarifa;
  patente?: string;
}

interface CheckInModalProps {
  room: HabitacionCardData;
  isOpen: boolean;
  configuracion?: HotelConfiguracionData;
  onClose: () => void;
  onSuccess?: (info: CheckInSuccessInfo) => void;
}

export function CheckInModal({
  room,
  isOpen,
  configuracion,
  onClose,
  onSuccess,
}: CheckInModalProps) {
  const esSwinger = isSwingerCategory(room.categoria.nombre);
  const esFeriadoHoy = Boolean(configuracion?.esFeriadoHoy);
  const esquemaRegularHoy = useMemo(() => detectEsquemaHoy(esFeriadoHoy), [esFeriadoHoy]);

  const matrizSwinger = configuracion?.matrizSwinger ?? DEFAULT_MATRIZ_SWINGER;
  const [swingerEsquema, setSwingerEsquema] = useState<EsquemaTarifaSwinger>('SWINGER_2P');

  const swingerTier = useMemo(
    () => findTarifaSwinger(matrizSwinger, swingerEsquema),
    [matrizSwinger, swingerEsquema]
  );

  const tarifaCategoria = useMemo(
    () =>
      findTarifaCategoria(
        configuracion?.matrizTarifas || DEFAULT_MATRIZ_TARIFAS,
        room.categoria.nombre
      ),
    [configuracion?.matrizTarifas, room.categoria.nombre]
  );

  const tramos: readonly number[] = esSwinger
    ? TRAMOS_SWINGER
    : esquemaRegularHoy === 'V_D_F'
    ? TRAMOS_V_D_F
    : TRAMOS_L_J;

  const preciosMapa = esSwinger
    ? swingerTier.precios
    : esquemaRegularHoy === 'V_D_F'
    ? tarifaCategoria.preciosVDF
    : tarifaCategoria.preciosLJ;

  const esquemaEfectivo: EsquemaTarifa = esSwinger ? swingerTier.esquema : esquemaRegularHoy;

  const [duracionMinutos, setDuracionMinutos] = useState<number>(tramos[0]);
  const [patente, setPatente] = useState<string>('');
  const [personasExtra, setPersonasExtra] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const duracionValida = tramos.includes(duracionMinutos) ? duracionMinutos : tramos[0];

  const precioBase = preciosMapa[duracionValida] ?? Object.values(preciosMapa)[0] ?? 13500;
  const recargoPorPersona = configuracion?.operacion.recargoPersonaAdicional ?? 4000;
  const precioPersonas = esSwinger ? 0 : personasExtra * recargoPorPersona;
  const totalEstimado = precioBase + precioPersonas;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await checkInAction({
        habitacionId: room.id,
        esPernocte: false,
        duracionMinutos: duracionValida,
        esquemaTarifa: esquemaEfectivo,
        montoBase: precioBase,
        patenteVehiculo: patente,
        personasAdicionales: esSwinger ? 0 : personasExtra,
      });

      if (res.error) {
        setError(res.error);
      } else {
        onSuccess?.({
          duracionMinutos: duracionValida,
          montoBase: totalEstimado,
          esquemaTarifa: esquemaEfectivo,
          patente: patente.trim().toUpperCase() || undefined,
        });
        onClose();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121217] border border-[#27272a] rounded-xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in-50 zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#27272a] flex items-center justify-between bg-zinc-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-mono uppercase tracking-tight">
                Check-In Express: Hab. {room.numero}
              </h2>
              <p className="text-xs font-mono text-zinc-400">
                {esSwinger
                  ? `${room.categoria.nombre} • ${swingerTier.personasLabel}`
                  : `${room.categoria.nombre} • Tarifa ${tarifaCategoria.categoria}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Esquema de tarifa vigente */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-950/80 border border-zinc-800 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <Calendar
                className={`w-3.5 h-3.5 ${esSwinger ? 'text-fuchsia-400' : 'text-amber-400'}`}
              />
              <span>Esquema:</span>
              <strong className="text-zinc-100">
                {esSwinger
                  ? 'Lunes a Lunes (Tarifa única Swinger)'
                  : getEsquemaLabel(esquemaRegularHoy)}
              </strong>
            </span>
            {!esSwinger && esFeriadoHoy && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase">
                Feriado
              </span>
            )}
          </div>

          {/* Selector de Cantidad de Personas (solo Swinger) */}
          {esSwinger && (
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-2">
                Cantidad de Personas
              </label>
              <div className="grid grid-cols-2 gap-2">
                {matrizSwinger.map((row) => {
                  const isSelected = swingerTier.esquema === row.esquema;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => setSwingerEsquema(row.esquema)}
                      className={`px-3 py-2.5 rounded-lg border text-left font-mono transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'bg-fuchsia-950/60 border-fuchsia-500 text-fuchsia-200 shadow-md shadow-fuchsia-950/30'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-xs font-bold">{row.personasLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selector de tramo horario con precios exactos */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-2">
              {esSwinger
                ? `Seleccione Tramo de Estadía (Swinger — ${swingerTier.personasLabel})`
                : `Seleccione Tramo de Estadía (${tarifaCategoria.categoria})`}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {tramos.map((min) => {
                const precio = preciosMapa[min] ?? 0;
                const isSelected = duracionValida === min;

                return (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDuracionMinutos(min)}
                    className={`p-2.5 rounded-lg border text-left font-mono transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200 shadow-md shadow-emerald-950/30'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-xs font-bold">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{formatDuracionMinutos(min)}</span>
                    </div>
                    <p className="text-sm font-bold text-white mt-1">
                      ${precio.toLocaleString('es-AR')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Patente Vehicular (Opcional) */}
          <div>
            <label
              htmlFor="patente"
              className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5"
            >
              Patente Vehículo (Opcional)
            </label>
            <div className="relative">
              <Car className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                id="patente"
                type="text"
                value={patente}
                onChange={(e) => setPatente(e.target.value.toUpperCase())}
                placeholder="Ej: AB 123 CD"
                maxLength={9}
                className="w-full bg-[#09090b] border border-[#27272a] rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 uppercase tracking-widest"
              />
            </div>
          </div>

          {/* Personas Adicionales (solo habitaciones regulares; Swinger ya tarifa por cantidad de personas) */}
          {!esSwinger && (
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                Personas Adicionales (Base: 2 personas)
              </label>
              <div className="flex items-center gap-3 bg-[#09090b] border border-[#27272a] rounded-lg p-2">
                <UserPlus className="w-4 h-4 text-zinc-500 ml-1" />
                <span className="text-xs font-mono text-zinc-300 flex-1">
                  {personasExtra === 0
                    ? 'Sin adicionales'
                    : `+${personasExtra} persona(s) (+$${precioPersonas.toLocaleString('es-AR')})`}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPersonasExtra(Math.max(0, personasExtra - 1))}
                    className="w-7 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-mono text-xs flex items-center justify-center cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-xs font-mono font-bold text-white">
                    {personasExtra}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPersonasExtra(personasExtra + 1)}
                    className="w-7 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-mono text-xs flex items-center justify-center cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Summary Box */}
          <div className="p-3 rounded-lg bg-zinc-950/80 border border-[#27272a] flex items-center justify-between text-xs font-mono">
            <div>
              <span className="text-zinc-400 block text-[10px] uppercase">
                Importe Inicial del Tramo
              </span>
              <span className="text-base font-bold text-emerald-400">
                ${totalEstimado.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="text-right text-[11px] text-zinc-400">
              <span>Duración: {formatDuracionMinutos(duracionValida)}</span>
              {esSwinger && (
                <span className="block text-fuchsia-300">{swingerTier.personasLabel}</span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="flex-1 py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-mono transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Activando...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Confirmar Check-In</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
