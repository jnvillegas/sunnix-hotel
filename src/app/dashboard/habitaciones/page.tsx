import { getEstadoSesionOperativa } from '@/actions/caja';
import { getCategoriasHabitacionAction, getHabitacionesRack } from '@/actions/rack';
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

  const [initialRooms, configuracion, categorias] = await Promise.all([
    getHabitacionesRack(),
    getConfiguracionAction(),
    getCategoriasHabitacionAction(),
  ]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <RackView
        initialRooms={initialRooms}
        configuracion={configuracion}
        categorias={categorias}
        isAdmin={session.usuario.rol === 'ADMIN'}
      />
    </div>
  );
}
