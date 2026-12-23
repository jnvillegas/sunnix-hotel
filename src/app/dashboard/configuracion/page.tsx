import { getEstadoSesionOperativa } from '@/actions/caja';
import { getConfiguracionAction } from '@/actions/configuracion';
import { getProductosKioskoResumenAction } from '@/actions/bar';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { ConfiguracionView } from '@/components/configuracion/ConfiguracionView';
import { Card, CardContent } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';

export default async function ConfiguracionPage() {
  const session = await getEstadoSesionOperativa();

  if (!session) {
    redirect('/login');
  }

  // Control de acceso estricto: solo ADMIN puede editar tarifas, feriados y catálogo de kiosco
  if (session.usuario.rol !== 'ADMIN') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-red-500/30 shadow-xl text-center p-0">
          <CardContent className="p-6 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-mono font-bold text-base text-foreground uppercase tracking-wider">
                Acceso Restringido (403)
              </h1>
              <p className="text-xs text-muted-foreground font-mono mt-1 leading-relaxed">
                La configuración del sistema, la matriz de tarifas y el catálogo de kiosco están restringidos exclusivamente a usuarios con rol{' '}
                <strong className="text-amber-600 dark:text-amber-400">ADMIN</strong>.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/dashboard"
                className={`${buttonVariants({ variant: 'secondary', size: 'sm' })} gap-2 font-mono text-xs`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver al Panel Principal</span>
              </Link>
            </div>
          </CardContent>
        </Card>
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
