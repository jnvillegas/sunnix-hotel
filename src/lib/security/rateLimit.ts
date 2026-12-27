/**
 * In-memory sliding-window rate limiter for authentication endpoints.
 * Automatically prunes expired entries to bound memory usage.
 */

interface RateLimitBucket {
  attempts: number[];
  lastSeen: number;
}

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_ATTEMPTS = 5;
const MAX_BUCKETS = 5000;

const buckets = new Map<string, RateLimitBucket>();

function pruneExpiredBuckets(now: number, windowMs: number): void {
  if (buckets.size <= 100) return;

  for (const [key, bucket] of buckets.entries()) {
    const active = bucket.attempts.filter((ts) => now - ts < windowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      bucket.attempts = active;
    }
  }

  // Hard cap eviction (oldest lastSeen first) if map still exceeds MAX_BUCKETS
  if (buckets.size > MAX_BUCKETS) {
    const sorted = Array.from(buckets.entries()).sort(
      (a, b) => a[1].lastSeen - b[1].lastSeen
    );
    const excess = buckets.size - MAX_BUCKETS;
    for (let i = 0; i < excess; i++) {
      buckets.delete(sorted[i][0]);
    }
  }
}

export interface RateLimitStatus {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  windowMs = DEFAULT_WINDOW_MS
): RateLimitStatus {
  const now = Date.now();
  pruneExpiredBuckets(now, windowMs);

  const bucket = buckets.get(key);
  if (!bucket) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const active = bucket.attempts.filter((ts) => now - ts < windowMs);
  bucket.attempts = active;
  bucket.lastSeen = now;

  if (active.length === 0) {
    buckets.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (active.length >= maxAttempts) {
    const oldestActive = active[0];
    const retryAfterMs = Math.max(0, windowMs - (now - oldestActive));
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordRateLimitFailure(
  key: string,
  windowMs = DEFAULT_WINDOW_MS
): void {
  const now = Date.now();
  pruneExpiredBuckets(now, windowMs);

  const existing = buckets.get(key);
  if (existing) {
    existing.attempts = existing.attempts.filter((ts) => now - ts < windowMs);
    existing.attempts.push(now);
    existing.lastSeen = now;
  } else {
    buckets.set(key, { attempts: [now], lastSeen: now });
  }
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
