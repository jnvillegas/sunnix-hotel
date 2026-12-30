import { getEstadoSesionOperativa } from '@/actions/caja';
import { getCajaPorTurnoAction } from '@/actions/cajaTurno';
import { getControlLimpiezaAction } from '@/actions/limpieza';
import { getNotificacionesOperativasAction } from '@/actions/notificaciones';
import { getHabitacionesRack } from '@/actions/rack';
import { ExecutiveDashboardView } from '@/components/dashboard/ExecutiveDashboardView';
import { redirect } from 'next/navigation';

export default async function DashboardGeneralPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol === 'MUCAMA') {
    redirect('/dashboard/limpieza');
  }

  const [initialRooms, cajaData, notificaciones, limpiezaData] = await Promise.all([
    getHabitacionesRack(),
    getCajaPorTurnoAction(),
    getNotificacionesOperativasAction(),
    getControlLimpiezaAction(),
  ]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <ExecutiveDashboardView
        initialRooms={initialRooms}
        cajaData={cajaData}
        notificaciones={notificaciones}
        limpiezaData={limpiezaData}
      />
    </div>
  );
}
