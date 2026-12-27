import {
  getEstadoSesionOperativa,
  getHistorialCajasAction,
  getLogsAuditoriaAction,
} from '@/actions/caja';
import { getHomeRouteForRole } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { AuditoriaView } from './AuditoriaView';

export default async function AuditoriaPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol !== 'ADMIN') {
    redirect(getHomeRouteForRole(session.usuario.rol));
  }

  const [cajas, logs] = await Promise.all([
    getHistorialCajasAction(),
    getLogsAuditoriaAction(),
  ]);

  return (
    <div className="max-w-7xl mx-auto">
      <AuditoriaView
        cajas={cajas}
        logs={logs}
        adminNombre={session.usuario.nombre_completo}
      />
    </div>
  );
}
