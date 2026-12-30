'use client';

import { Suspense, useActionState, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { loginAction, type AuthActionResult } from '@/actions/auth';
import { CheckCircle2, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { SunnixLogo } from '@/components/layout/SunnixLogo';

function CierreExitosoNotice() {
  const searchParams = useSearchParams();
  const cierreExitoso = searchParams.has('cierre');

  if (!cierreExitoso) {
    return null;
  }

  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>Turno sellado correctamente. Tu sesión de caja fue cerrada.</span>
    </div>
  );
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);

  const [state, formAction, isPending] = useActionState<AuthActionResult, FormData>(
    async (_prevState, formData) => {
      const result = await loginAction(formData);
      return result || {};
    },
    {}
  );

  return (
    <div className="relative flex min-h-dvh w-full overflow-hidden bg-neutral-950 text-foreground">
      {/* Full-bleed architectural hotel reception photograph */}
      <Image
        src="/images/login/hotel-lobby.jpg"
        alt="Recepción arquitectónica de Sunnix Hotel"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center select-none"
      />

      {/* Directional vignette for effortless text contrast on the lower right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20"
      />

      {/* Theme switcher */}
      <div className="fixed top-5 right-5 z-20">
        <ThemeToggle />
      </div>

      {/* Floating Left Authentication Panel */}
      <div className="relative z-10 flex w-full items-stretch justify-center p-4 sm:p-6 lg:w-auto lg:justify-start">
        <section
          aria-label="Inicio de sesión"
          className="flex min-h-[calc(100dvh-2rem)] w-full max-w-[420px] flex-col justify-between rounded-3xl border border-border/70 bg-card/95 px-7 py-9 shadow-2xl backdrop-blur-md sm:min-h-[calc(100dvh-3rem)] sm:px-10 sm:py-11 lg:w-[400px]"
        >
          {/* Brand Header */}
          <div className="flex justify-center pt-1">
            <SunnixLogo size="md" />
          </div>

          {/* Main Form Area */}
          <div className="my-auto py-8">
            <div className="mb-7">
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                Bienvenido de nuevo
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Ingresá a tu cuenta de Sunnix Hotel para continuar operando.
              </p>
            </div>

            <Suspense fallback={null}>
              <CierreExitosoNotice />
            </Suspense>

            {state?.error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{state.error}</span>
              </div>
            )}

            <form action={formAction} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="identifier"
                  className="block text-sm font-medium text-foreground"
                >
                  Usuario o correo
                </label>
                <Input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  placeholder="Ingrese su usuario o correo"
                  className="h-11 rounded-xl border-border bg-background px-3.5 text-sm transition-colors duration-200"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-foreground"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="Ingresá tu contraseña"
                    className="h-11 rounded-xl border-border bg-background pr-11 pl-3.5 text-sm transition-colors duration-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="mt-2 h-11 w-full rounded-xl bg-teal-600 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-teal-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 cursor-pointer"
              >
                {isPending ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
                    <span>Validando credenciales...</span>
                  </span>
                ) : (
                  <span>Iniciar Sesión</span>
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Acceso exclusivo para personal autorizado.
            </p>
          </div>

          {/* Minimal Footer */}
          <footer className="pt-2 text-center text-xs text-muted-foreground">
            © 2026 Sunnix Hotel · Gestión hotelera
          </footer>
        </section>
      </div>

      {/* Editorial Statement anchored on the right photographic canvas */}
      <aside className="relative z-10 hidden flex-1 flex-col justify-end p-12 xl:p-16 lg:flex">
        <div className="max-w-2xl">
          <span
            aria-hidden="true"
            className="block font-serif text-5xl leading-none text-teal-300/90 select-none"
          >
            &ldquo;
          </span>
          <blockquote className="mt-2 text-2xl leading-[1.35] font-medium tracking-[-0.015em] text-white drop-shadow-xs xl:text-[28px]">
            Controlá cada habitación en tiempo real, cerrá cada turno con arqueo ciego y coordiná recepción, bar y limpieza desde un solo lugar.
          </blockquote>
          <p className="mt-5 text-sm font-medium text-white/80">
            Sunnix Hotel · Recepción, Turnos y Control Operativo
          </p>
        </div>
      </aside>
    </div>
  );
}
