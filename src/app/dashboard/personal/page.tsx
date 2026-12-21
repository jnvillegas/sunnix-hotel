import { getEstadoSesionOperativa } from '@/actions/caja';
import { getInformacionPersonalAction } from '@/actions/personal';
import { redirect } from 'next/navigation';
import { PersonalView } from '@/components/personal/PersonalView';

export default async function PersonalPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  const initialData = await getInformacionPersonalAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <PersonalView initialData={initialData} />
    </div>
  );
}
