import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { campaignRoutes } from './routes/campaigns';
import { governanceRoutes } from './routes/governance';
import { analyticsRoutes } from './routes/analytics';
import { tokenRoutes } from './routes/token';
import { verifierRoutes } from './routes/verifiers';
import { healthRoutes } from './routes/health';
import { rateLimiter } from './middleware/rate-limiter';
import { requestId } from './middleware/request-id';
import { env } from './config/env';
import { runMigrations } from './db';
import { startIndexer } from './indexer';

/**
 * HopeDAO API Server
 *
 * Built with Hono — a fast, lightweight Web Standards-based web framework.
 * Runs on Bun for maximum performance.
 *
 * API routes:
 *   /api/health        — Health check, readiness, and liveness probes
 *   /api/campaigns     — Campaign CRUD and donation queries
 *   /api/governance    — Governance proposals and voting
 *   /api/analytics     — Platform-wide statistics
 *   /api/token         — HOPE token info and balances
 *   /api/verifiers     — Verifier registry and reputation
 */
const app = new Hono();

// ==================== Middleware ====================
app.use('*', requestId());
app.use('*', logger());
app.use('/api/*', rateLimiter(100, 60_000)); // 100 req/min per IP
app.use('*', prettyJSON());
app.use(
    '*',
    cors({
        origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        allowHeaders: ['Content-Type', 'Authorization'],
        maxAge: 86400,
    }),
);

// ==================== Routes ====================
app.route('/api/health', healthRoutes);
app.route('/api/campaigns', campaignRoutes);
app.route('/api/governance', governanceRoutes);
app.route('/api/analytics', analyticsRoutes);
app.route('/api/token', tokenRoutes);
app.route('/api/verifiers', verifierRoutes);

// ==================== Root ====================
app.get('/', (c) => {
    return c.json({
        name: 'HopeDAO API',
        version: '0.1.0',
        description: 'Backend API for the HopeDAO decentralized crowdfunding platform',
        docs: '/api/health',
        endpoints: {
            health: '/api/health',
            campaigns: '/api/campaigns',
            governance: '/api/governance/proposals',
            analytics: '/api/analytics/overview',
            token: '/api/token/info',
            verifiers: '/api/verifiers',
        },
    });
});

// ==================== 404 Handler ====================
app.notFound((c) => {
    return c.json({ error: 'Not Found', message: `Route ${c.req.path} not found` }, 404);
});

// ==================== Error Handler ====================
app.onError((err, c) => {
    console.error(`[${c.get('requestId')}] Unhandled error:`, err.message, err.stack);
    return c.json(
        {
            error: 'Internal Server Error',
            message: env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
            requestId: c.get('requestId'),
        },
        500,
    );
});

// ==================== Startup Sequence ====================

/**
 * Run startup tasks: DB migrations, event indexer.
 * Failures are logged but do not prevent the server from starting
 * (the /api/health/ready endpoint will report the actual readiness).
 */
async function bootstrap(): Promise<void> {
    try {
        await runMigrations();
    } catch (error) {
        console.error('⚠️  Migration failed — server may not function correctly:', error);
    }

    // Start the blockchain event indexer in the background
    startIndexer();
}

bootstrap().then(() => {
    console.log(`🚀 HopeDAO API running at http://localhost:${env.PORT} [${env.NODE_ENV}]`);
}).catch((error) => {
    console.error('💀 Fatal startup error:', error);
    process.exit(1);
});

// ==================== Graceful Shutdown ====================

/**
 * Handle SIGINT / SIGTERM for graceful shutdown.
 * Closes the database connection pool before exiting.
 */
async function shutdown(signal: string): Promise<void> {
    console.log(`\n🛑 Received ${signal} — shutting down gracefully...`);
    try {
        const { client } = await import('./db');
        await client.end();
        console.log('🗄️  Database connections closed.');
    } catch {
        // Best-effort cleanup
    }
    process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default {
    port: env.PORT,
    fetch: app.fetch,
};
