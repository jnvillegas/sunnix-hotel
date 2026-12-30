import {
  getEstadoSesionOperativa,
  getHabitacionesOcupadasPasePostaAction,
} from '@/actions/caja';
import { redirect } from 'next/navigation';
import { CierreCajaForm } from './CierreCajaForm';

export default async function CierreCajaPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  if (session.usuario.rol === 'MUCAMA') {
    redirect('/dashboard/limpieza');
  }

  // Si no tiene una caja abierta, no puede cerrar caja: redirigir a apertura
  if (!session.caja_activa || session.caja_activa.estado !== 'ABIERTA') {
    redirect('/caja/apertura');
  }

  const pasePosta = await getHabitacionesOcupadasPasePostaAction();

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8 relative print:p-0 print:bg-white print:text-black">
      {/* Background Grid Pattern */}
      <div className="no-print fixed inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10 print:max-w-none">
        <CierreCajaForm
          cajaSesionId={session.caja_activa.id}
          cajeroNombre={session.usuario.nombre_completo}
          rol={session.usuario.rol}
          fechaApertura={session.caja_activa.fecha_apertura}
          pasePosta={pasePosta}
        />
      </div>
    </div>
  );
}
