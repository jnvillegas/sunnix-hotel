import { getEstadoSesionOperativa } from '@/actions/caja';
import { getHabitacionesRack } from '@/actions/rack';
import { getConfiguracionAction } from '@/actions/configuracion';
import { getHomeRouteForRole } from '@/lib/auth/sessionGuard';
import { RackView } from '@/components/rack/RackView';
import { redirect } from 'next/navigation';

export default async function HabitacionesPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol === 'MUCAMA') {
    redirect(getHomeRouteForRole(session.usuario.rol));
  }

  const [initialRooms, configuracion] = await Promise.all([
    getHabitacionesRack(),
    getConfiguracionAction(),
  ]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <RackView initialRooms={initialRooms} configuracion={configuracion} />
    </div>
  );
}
