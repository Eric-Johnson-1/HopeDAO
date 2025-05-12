import { Hono } from 'hono';
import { db } from '../db';
import { sql } from 'drizzle-orm';

/**
 * Health check routes for monitoring and readiness probes.
 * Used by load balancers, Kubernetes, and monitoring systems.
 */
export const healthRoutes = new Hono();

/**
 * GET /api/health — Basic health check with uptime info.
 */
healthRoutes.get('/', (c) => {
    return c.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: '0.1.0',
        environment: process.env.NODE_ENV || 'development',
    });
});

/**
 * GET /api/health/ready — Readiness probe (checks database connectivity).
 */
healthRoutes.get('/ready', async (c) => {
    try {
        // Verify database connection with a simple query
        await db.execute(sql`SELECT 1`);
        return c.json({ status: 'ready', database: 'connected' });
    } catch (error) {
        return c.json(
            {
                status: 'not ready',
                database: 'disconnected',
                error: error instanceof Error ? error.message : 'Unknown error',
            },
            503,
        );
    }
});

/**
 * GET /api/health/live — Liveness probe (always returns OK if the process is running).
 */
healthRoutes.get('/live', (c) => {
    return c.json({ status: 'alive' });
});
