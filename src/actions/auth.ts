'use server';

import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedSession } from '@/lib/auth/sessionGuard';
import { resolveLoginEmail } from '@/lib/auth/username';
import {
  cambiarMiPasswordSchema,
  loginSchema,
} from '@/lib/validation/schemas';
import {
  checkRateLimit,
  recordRateLimitFailure,
  resetRateLimit,
} from '@/lib/security/rateLimit';
import { redirect } from 'next/navigation';

export interface AuthActionResult {
  error?: string;
  success?: boolean;
}

export type ChangePasswordActionResult =
  | { ok: true }
  | { ok: false; error: string };

async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwardedFor = headerStore.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  const realIp = headerStore.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return 'unknown';
}

export async function loginAction(formData: FormData): Promise<AuthActionResult> {
  const rawIdentifier = formData.get('identifier') ?? formData.get('email') ?? '';
  const parsed = loginSchema.safeParse({
    identifier: String(rawIdentifier),
    password: String(formData.get('password') ?? ''),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ||
        'Por favor ingrese su usuario o correo y contraseña.',
    };
  }

  const normalizedIdentifier = parsed.data.identifier.trim().toLowerCase();
  const resolvedEmail = resolveLoginEmail(normalizedIdentifier);
  const password = parsed.data.password;

  const clientIp = await getClientIp();
  const identifierBucketKey = `email:${resolvedEmail}`;
  const ipBucketKey = `ip:${clientIp}`;

  const identifierRateStatus = checkRateLimit(identifierBucketKey, 5);
  const ipRateStatus = checkRateLimit(ipBucketKey, 20);

  if (!identifierRateStatus.allowed || !ipRateStatus.allowed) {
    const retrySeconds = Math.max(
      identifierRateStatus.retryAfterSeconds,
      ipRateStatus.retryAfterSeconds
    );
    const minutes = Math.max(1, Math.ceil(retrySeconds / 60));
    return {
      error: `Demasiados intentos fallidos. Intente nuevamente en ${minutes} minuto(s).`,
    };
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password,
    });

    if (error) {
      recordRateLimitFailure(identifierBucketKey);
      recordRateLimitFailure(ipBucketKey);
      return { error: 'Credenciales inválidas.' };
    }

    resetRateLimit(identifierBucketKey);
  } catch (err) {
    console.error('Authentication error:', err);
    recordRateLimitFailure(identifierBucketKey);
    recordRateLimitFailure(ipBucketKey);
    return { error: 'Credenciales inválidas.' };
  }

  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.error('Logout error:', err);
  }

  redirect('/login');
}

export async function cambiarMiPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ChangePasswordActionResult> {
  const session = await getAuthenticatedSession();
  if (!session) {
    return { ok: false, error: 'No autenticado. Debe iniciar sesión.' };
  }

  const email = session.usuario_email?.toLowerCase();
  if (!email) {
    return {
      ok: false,
      error: 'No se pudo verificar el correo de la cuenta autenticada.',
    };
  }

  const parsed = cambiarMiPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ||
        'Verifique los datos ingresados.',
    };
  }

  const rateKey = `pwd:${session.usuario.id}`;
  const rateStatus = checkRateLimit(rateKey, 5);
  if (!rateStatus.allowed) {
    const minutes = Math.max(1, Math.ceil(rateStatus.retryAfterSeconds / 60));
    return {
      ok: false,
      error: `Demasiados intentos fallidos. Intente nuevamente en ${minutes} minuto(s).`,
    };
  }

  try {
    const supabase = await createClient();

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.currentPassword,
    });

    if (verifyError) {
      recordRateLimitFailure(rateKey);
      return { ok: false, error: 'La contraseña actual es incorrecta.' };
    }

    resetRateLimit(rateKey);

    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
    });

    if (updateError) {
      console.error('Password update error:', updateError.message);
      return {
        ok: false,
        error: 'No se pudo actualizar la contraseña. Intente nuevamente.',
      };
    }

    return { ok: true };
  } catch (err) {
    console.error('Unexpected password change error:', err);
    return {
      ok: false,
      error: 'Ocurrió un error al actualizar la contraseña.',
    };
  }
}
