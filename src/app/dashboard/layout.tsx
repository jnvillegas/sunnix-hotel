import { Suspense } from 'react';
import { Bell } from 'lucide-react';
import { getEstadoSesionOperativa } from '@/actions/caja';
import { getRoleLabel } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { NotificationsSlot } from '@/components/layout/NotificationsSlot';

function NotificationsFallback() {
  return (
    <div
      aria-label="Notificaciones del hotel"
      className="size-9 rounded-xl border border-border bg-background flex items-center justify-center text-muted-foreground opacity-70"
    >
      <Bell className="size-4" />
    </div>
  );
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.bloqueado_por_caja) {
    redirect('/caja/apertura');
  }

  const rolLabel = getRoleLabel(session.usuario.rol);

  const notificationsSlot =
    session.usuario.rol === 'MUCAMA' ? null : (
      <Suspense fallback={<NotificationsFallback />}>
        <NotificationsSlot />
      </Suspense>
    );

  return (
    <DashboardShell
      usuarioRol={session.usuario.rol}
      usuarioNombre={session.usuario.nombre_completo}
      usuarioEmail={session.usuario_email ?? null}
      usuarioRolLabel={rolLabel}
      cajaAbierta={session.caja_activa?.estado === 'ABIERTA'}
      cajaTurno={session.caja_activa?.turno ?? null}
      cajaApertura={session.caja_activa?.fecha_apertura ?? null}
      notificationsSlot={notificationsSlot}
    >
      {children}
    </DashboardShell>
  );
}
