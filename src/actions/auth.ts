'use server';

import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation/schemas';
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
  const parsed = loginSchema.safeParse({
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ||
        'Por favor ingrese correo electrónico y contraseña.',
    };
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  const clientIp = await getClientIp();
  const emailBucketKey = `email:${email}`;
  const ipBucketKey = `ip:${clientIp}`;

  const emailRateStatus = checkRateLimit(emailBucketKey, 5);
  const ipRateStatus = checkRateLimit(ipBucketKey, 20);

  if (!emailRateStatus.allowed || !ipRateStatus.allowed) {
    const retrySeconds = Math.max(
      emailRateStatus.retryAfterSeconds,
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
      email,
      password,
    });

    if (error) {
      recordRateLimitFailure(emailBucketKey);
      recordRateLimitFailure(ipBucketKey);
      return { error: 'Credenciales inválidas.' };
    }

    resetRateLimit(emailBucketKey);
  } catch (err) {
    console.error('Authentication error:', err);
    recordRateLimitFailure(emailBucketKey);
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
