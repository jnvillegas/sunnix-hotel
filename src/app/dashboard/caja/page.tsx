import { getEstadoSesionOperativa } from '@/actions/caja';
import { getCajaPorTurnoAction } from '@/actions/cajaTurno';
import { getHomeRouteForRole } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { CajaTurnoView } from '@/components/cajaTurno/CajaTurnoView';

export default async function CajaDashboardPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol === 'MUCAMA') {
    redirect(getHomeRouteForRole(session.usuario.rol));
  }

  const initialData = await getCajaPorTurnoAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <CajaTurnoView initialData={initialData} />
    </div>
  );
}
