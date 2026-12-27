import { getEstadoSesionOperativa } from '@/actions/caja';
import { getConfiguracionAction } from '@/actions/configuracion';
import { getProductosKioskoResumenAction } from '@/actions/bar';
import { getHomeRouteForRole } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { ConfiguracionView } from '@/components/configuracion/ConfiguracionView';

export default async function ConfiguracionPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol !== 'ADMIN') {
    redirect(getHomeRouteForRole(session.usuario.rol));
  }

  const [initialConfig, initialProductos] = await Promise.all([
    getConfiguracionAction(),
    getProductosKioskoResumenAction(true),
  ]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <ConfiguracionView
        initialConfig={initialConfig}
        initialProductos={initialProductos}
      />
    </div>
  );
}
