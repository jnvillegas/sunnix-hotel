import { getEstadoSesionOperativa } from '@/actions/caja';
import { getConfiguracionAction } from '@/actions/configuracion';
import { getProductosKioskoResumenAction } from '@/actions/bar';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { ConfiguracionView } from '@/components/configuracion/ConfiguracionView';

export default async function ConfiguracionPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  // Control de acceso estricto: solo ADMIN puede editar tarifas, feriados y catálogo de kiosco
  if (session.usuario.rol !== 'ADMIN') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#121217] border border-red-500/40 rounded-2xl p-6 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-red-950/50 border border-red-500/40 text-red-400 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-mono font-bold text-base text-white uppercase tracking-wider">
              Acceso Restringido (403)
            </h1>
            <p className="text-xs text-zinc-400 font-mono mt-1 leading-relaxed">
              La configuración del sistema, la matriz de tarifas y el catálogo de kiosco están restringidos exclusivamente a usuarios con rol{' '}
              <strong className="text-amber-400">ADMIN</strong>.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al Panel Principal</span>
            </Link>
          </div>
        </div>
      </div>
    );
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
