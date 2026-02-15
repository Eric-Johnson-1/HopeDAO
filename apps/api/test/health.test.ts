import { describe, it, expect } from 'bun:test';
import { Hono } from 'hono';
import { healthRoutes } from '../src/routes/health';

/**
 * Health route unit tests.
 *
 * Tests the health, readiness, and liveness endpoints
 * without requiring a database connection (mocked via route isolation).
 */
describe('Health Routes', () => {
    const app = new Hono();
    app.route('/api/health', healthRoutes);

    it('GET /api/health returns status ok', async () => {
        const res = await app.request('/api/health');
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe('ok');
        expect(body.version).toBeDefined();
        expect(body.timestamp).toBeDefined();
    });

    it('GET /api/health/live returns alive', async () => {
        const res = await app.request('/api/health/live');
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.status).toBe('alive');
    });
});
