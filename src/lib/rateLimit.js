/**
 * @fileoverview Best-effort in-memory per-IP rate limiter for API routes.
 * Note: Per-instance only; not a substitute for distributed rate limiting on
 * multi-instance serverless deployments.
 */

const DEFAULT_MAX_REQUESTS = 60;
const DEFAULT_WINDOW_MS = 60_000;

/** @type {Map<string, { count: number, resetAt: number }>} */
const buckets = new Map();

/**
 * Check and record one request against the IP rate-limit bucket.
 * @param {Request} request
 * @param {{ maxRequests?: number, windowMs?: number, now?: number }} [opts]
 * @returns {{ allowed: boolean, retryAfterSec?: number }}
 */
export function checkRateLimit(request, opts = {}) {
  const maxRequests = opts.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const windowMs = opts.windowMs ?? DEFAULT_WINDOW_MS;
  const now = opts.now ?? Date.now();

  const forwarded = request.headers.get('x-forwarded-for');
  const ip =
    (forwarded ? forwarded.split(',')[0].trim() : null) ||
    request.headers.get('x-real-ip') ||
    'local';

  const entry = buckets.get(ip);
  if (!entry || now >= entry.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  entry.count += 1;
  return { allowed: true };
}

/**
 * Clear all in-memory rate-limit buckets (for unit tests).
 */
export function resetRateLimitBuckets() {
  buckets.clear();
}
