import { getEstadoSesionOperativa } from '@/actions/caja';
import { getReportesGerencialesAction } from '@/actions/reportes';
import { getHomeRouteForRole } from '@/lib/auth/sessionGuard';
import { redirect } from 'next/navigation';
import { ReportsView } from '@/components/reports/ReportsView';

export default async function ReportesPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol !== 'ADMIN') {
    redirect(getHomeRouteForRole(session.usuario.rol));
  }

  const reportData = await getReportesGerencialesAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <ReportsView initialData={reportData} />
    </div>
  );
}
