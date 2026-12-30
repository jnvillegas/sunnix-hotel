export const INTERNAL_STAFF_EMAIL_DOMAIN = 'personal.sunnix.local';

export const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_REGEX.test(normalizeUsername(raw));
}

export function usernameToAuthEmail(username: string): string {
  const normalized = normalizeUsername(username);
  return `${normalized}@${INTERNAL_STAFF_EMAIL_DOMAIN}`;
}

export function resolveLoginEmail(identifier: string): string {
  const normalized = identifier.trim().toLowerCase();
  if (normalized.includes('@')) {
    return normalized;
  }
  return usernameToAuthEmail(normalized);
}

export function isInternalStaffEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${INTERNAL_STAFF_EMAIL_DOMAIN}`);
}
