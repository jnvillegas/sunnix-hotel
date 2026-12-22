import { getEstadoSesionOperativa } from '@/actions/caja';
import { getHabitacionesRack } from '@/actions/rack';
import { getConfiguracionAction } from '@/actions/configuracion';
import { RackView } from '@/components/rack/RackView';
import { redirect } from 'next/navigation';

export default async function HabitacionesPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  const [initialRooms, configuracion] = await Promise.all([
    getHabitacionesRack(),
    getConfiguracionAction(),
  ]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Main Rack View */}
      <RackView initialRooms={initialRooms} configuracion={configuracion} />
    </div>
  );
}
