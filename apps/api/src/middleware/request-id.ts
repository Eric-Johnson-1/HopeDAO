import type { Context, Next } from 'hono';

/**
 * Middleware that attaches a unique request ID to every response.
 *
 * Uses the client-provided X-Request-ID header if present (e.g., from a
 * reverse proxy like Nginx). Otherwise, generates a new UUID v4.
 *
 * The request ID is returned in the X-Request-ID response header and can
 * be used for distributed tracing and log correlation.
 */
export function requestId() {
    return async (c: Context, next: Next) => {
        const id =
            c.req.header('x-request-id') ?? crypto.randomUUID();

        c.set('requestId', id);
        c.header('X-Request-ID', id);

        await next();
    };
}
