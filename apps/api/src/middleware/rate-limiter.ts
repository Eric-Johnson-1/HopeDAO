import type { Context, Next } from 'hono';

/**
 * In-memory sliding window rate limiter for Hono.
 *
 * Uses a Map to track request counts per key (IP address).
 * Resets automatically on the sliding window boundary.
 *
 * ⚠️  This is a single-instance rate limiter. In a multi-instance deployment,
 *     use Redis-based rate limiting (e.g., @hono-rate-limiter/redis) or
 *     delegate rate limiting to a reverse proxy (Nginx, Cloudflare).
 *
 * @param limit Maximum requests per window.
 * @param windowMs Window duration in milliseconds (default: 60s).
 */
export function rateLimiter(limit: number = 60, windowMs: number = 60_000) {
    /** Request count and window start time per key. */
    const store = new Map<string, { count: number; resetAt: number }>();

    // Periodic cleanup to prevent memory leaks
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of store) {
            if (now > entry.resetAt) {
                store.delete(key);
            }
        }
    }, windowMs * 2);

    // Ensure the cleanup timer doesn't prevent process exit
    if (cleanupTimer.unref) cleanupTimer.unref();

    return async (c: Context, next: Next) => {
        // Determine client IP from standard proxy headers with fallback chain.
        // In production, configure your reverse proxy to set X-Forwarded-For or CF-Connecting-IP.
        const clientIp =
            c.req.header('cf-connecting-ip') ||
            c.req.header('x-real-ip') ||
            c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
            'unknown';

        const key = clientIp;
        const now = Date.now();
        const entry = store.get(key);

        if (!entry || now > entry.resetAt) {
            // New window
            store.set(key, { count: 1, resetAt: now + windowMs });
            c.header('X-RateLimit-Limit', String(limit));
            c.header('X-RateLimit-Remaining', String(limit - 1));
            return next();
        }

        if (entry.count >= limit) {
            const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
            c.header('Retry-After', String(retryAfter));
            c.header('X-RateLimit-Limit', String(limit));
            c.header('X-RateLimit-Remaining', '0');

            return c.json(
                {
                    error: 'Too Many Requests',
                    message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
                    retryAfter,
                },
                429,
            );
        }

        entry.count++;
        c.header('X-RateLimit-Limit', String(limit));
        c.header('X-RateLimit-Remaining', String(limit - entry.count));
        return next();
    };
}
