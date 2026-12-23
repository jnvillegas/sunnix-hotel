'use client';

import { useActionState, useEffect, useState } from 'react';
import { loginAction, loginDemoAction, type AuthActionResult } from '@/actions/auth';
import { Lock, Mail, ShieldAlert, Sparkles, Terminal, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export default function LoginPage() {
  const [cierreExitoso, setCierreExitoso] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('cierre=')) {
      setCierreExitoso(true);
    }
  }, []);

  const [state, formAction, isPending] = useActionState<AuthActionResult, FormData>(
    async (_prevState, formData) => {
      const result = await loginAction(formData);
      return result || {};
    },
    {}
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 relative">
      {/* Background grid accent */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />

      {/* Theme toggle */}
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md z-10">
        {/* Header badge */}
        <div className="flex items-center justify-center gap-2 mb-3">
          <Badge
            variant="outline"
            className="h-auto px-3 py-1 bg-card border-border text-xs font-mono text-muted-foreground gap-2 shadow-xs"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>COMMAND CENTER v1.0</span>
          </Badge>
        </div>

        {/* Card */}
        <Card className="border border-border shadow-2xl py-0 backdrop-blur-md">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400">
                <Terminal className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-foreground font-mono">
                  SUNNIX PMS
                </h1>
                <p className="text-xs text-muted-foreground">
                  Puesto de Recepción & Control Operativo
                </p>
              </div>
            </div>

            {cierreExitoso && (
              <div className="mb-5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2 font-mono">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Turno sellado exitosamente. Sesión de caja cerrada y deslogueada [CAJA-05].</span>
              </div>
            )}

            {state?.error && (
              <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{state.error}</span>
              </div>
            )}

            <form action={formAction} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium uppercase tracking-wider text-foreground/80 mb-1.5 font-mono"
                >
                  Usuario / Correo
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="operador@sunnix.local"
                    className="h-9 pl-9 bg-background"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium uppercase tracking-wider text-foreground/80 mb-1.5 font-mono"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    placeholder="••••••••"
                    className="h-9 pl-9 bg-background"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="w-full h-10 mt-2 font-semibold tracking-wide cursor-pointer"
              >
                {isPending ? (
                  <>
                    <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    <span>Validando credenciales...</span>
                  </>
                ) : (
                  <span>Ingresar al Sistema</span>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await loginDemoAction();
                }}
                className="w-full h-9 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 hover:border-emerald-500/50 text-emerald-700 dark:text-emerald-400 text-xs font-mono tracking-wide cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Acceso Rápido Preview (Command Center)</span>
              </Button>
            </form>

            <Separator className="mt-6 mb-4" />
            <div className="text-center">
              <p className="text-[11px] text-muted-foreground font-mono">
                Acceso restringido y auditado. Protocolo anti-fraude activo.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
