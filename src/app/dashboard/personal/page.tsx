import { getEstadoSesionOperativa } from '@/actions/caja';
import { getInformacionPersonalAction } from '@/actions/personal';
import { getHomeRouteForRole } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { PersonalView } from '@/components/personal/PersonalView';

export default async function PersonalPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (
    session.usuario.rol !== 'ADMIN' &&
    session.usuario.rol !== 'SUPERVISOR' &&
    session.usuario.rol !== 'RECEPCIONISTA'
  ) {
    redirect(getHomeRouteForRole(session.usuario.rol));
  }

  const initialData = await getInformacionPersonalAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <PersonalView
        initialData={initialData}
        usuarioRol={session.usuario.rol}
        currentUserId={session.usuario.id}
      />
    </div>
  );
}
