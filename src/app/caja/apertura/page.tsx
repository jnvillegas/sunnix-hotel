import { getEstadoSesionOperativa, getUltimoPasePostaAction } from '@/actions/caja';
import { DEFAULT_WORK_SHIFT_TIMEZONE } from '@/lib/shifts/workShifts';
import { redirect } from 'next/navigation';
import { AperturaCajaForm } from './form';
import { BedDouble, CircleAlert, Clock, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export default async function AperturaCajaPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol === 'MUCAMA') {
    redirect('/dashboard/limpieza');
  }

  // Si ya tiene una caja abierta, no hace falta abrir otra: ir directo a dashboard
  if (session.caja_activa) {
    redirect('/dashboard');
  }

  const ultimoPasePosta = await getUltimoPasePostaAction();

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 relative">
      {/* Background accent */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />

      {/* Theme toggle */}
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-xl z-10 space-y-4">
        {/* Security Alert Header */}
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 flex items-start gap-3 backdrop-blur-sm">
          <CircleAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold uppercase tracking-wider font-mono">
              Bloqueo Operativo Preventivo [CAJA-01]
            </p>
            <p className="opacity-85 mt-0.5">
              El Rack de habitaciones y los despachos se encuentran bloqueados hasta que declare el fondo de caja inicial.
            </p>
          </div>
        </div>

        {/* Pase de Posta recibido del turno anterior */}
        {ultimoPasePosta && ultimoPasePosta.habitaciones.length > 0 && (
          <Card className="border border-blue-500/30 shadow-xl py-0">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-mono text-xs font-bold uppercase">
                  <BedDouble className="w-4 h-4 shrink-0" />
                  <span>Pase de Posta Recibido del Turno Anterior</span>
                </div>
                <Badge className="text-[10px] font-mono font-bold bg-blue-500/10 border-blue-500/25 text-blue-700 dark:text-blue-400">
                  {ultimoPasePosta.habitaciones.length} ocupada(s)
                </Badge>
              </div>

              <p className="text-[11px] font-mono text-muted-foreground">
                Entregado por <strong className="text-foreground">{ultimoPasePosta.cajeroSaliente}</strong>
                {ultimoPasePosta.fechaCierre
                  ? ` el ${new Date(ultimoPasePosta.fechaCierre).toLocaleString('es-AR', {
                      timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })} hs`
                  : ''}
                . Estas habitaciones permanecen activas y su cobro corresponderá a su turno.
              </p>

              <div className="space-y-1.5">
                {ultimoPasePosta.habitaciones.map((hab) => {
                  const horaIng = new Date(hab.fecha_ingreso).toLocaleTimeString('es-AR', {
                    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  });
                  const horaVenc = new Date(hab.fecha_vencimiento_estimada).toLocaleTimeString('es-AR', {
                    timeZone: DEFAULT_WORK_SHIFT_TIMEZONE,
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  });
                  return (
                    <div
                      key={hab.estadia_id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border text-xs font-mono"
                    >
                      <div>
                        <span className="font-bold text-foreground">Hab. {hab.habitacion_numero}</span>
                        <span className="text-muted-foreground ml-2">{hab.categoria}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          {horaIng} → {horaVenc}
                        </span>
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          ${hab.saldo_pendiente.toLocaleString('es-AR')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Card */}
        <Card className="border border-border shadow-2xl py-0">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-foreground font-mono uppercase tracking-tight">
                    Apertura de Turno
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    Registro de Fondo Inicial en Efectivo
                  </p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="secondary" className="font-mono text-[11px] uppercase rounded-md">
                  {session.usuario.rol}
                </Badge>
                <p className="text-[11px] text-muted-foreground font-mono mt-1">
                  {session.usuario.nombre_completo}
                </p>
              </div>
            </div>

            <AperturaCajaForm
              saldoEsperado={ultimoPasePosta ? ultimoPasePosta.saldoProximoTurno : null}
              cajeroSaliente={ultimoPasePosta?.cajeroSaliente ?? null}
              fechaCierreAnterior={ultimoPasePosta?.fechaCierre ?? null}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
