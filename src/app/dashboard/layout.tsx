import { getEstadoSesionOperativa } from '@/actions/caja';
import { getNotificacionesOperativasAction } from '@/actions/notificaciones';
import { getRoleLabel } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';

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

  const notificaciones =
    session.usuario.rol === 'MUCAMA'
      ? []
      : await getNotificacionesOperativasAction();

  const rolLabel = getRoleLabel(session.usuario.rol);

  return (
    <div className="min-h-screen bg-background text-foreground flex font-sans transition-colors">
      {/* 1. Left Sidebar filtered by authenticated user role */}
      <Sidebar usuarioRol={session.usuario.rol} />

      {/* 2. Main Workspace (TopBar + Content) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopBar
          usuarioNombre={session.usuario.nombre_completo}
          usuarioRol={rolLabel}
          rolCode={session.usuario.rol}
          cajaAbierta={session.caja_activa?.estado === 'ABIERTA'}
          cajaTurno={session.caja_activa?.turno ?? null}
          cajaApertura={session.caja_activa?.fecha_apertura ?? null}
          notificaciones={notificaciones}
        />

        {/* Workspace Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
