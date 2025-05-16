import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq, desc, count } from 'drizzle-orm';
import { db } from '../db';
import { proposals } from '../db/schema';

/**
 * Governance route handlers.
 * Reads proposal data from the indexed database cache.
 */
export const governanceRoutes = new Hono();

// ==================== Schemas ====================

const proposalQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z
        .enum(['all', 'active', 'pending', 'defeated', 'succeeded', 'queued', 'executed', 'cancelled'])
        .default('all'),
});

const proposalIdSchema = z.object({
    id: z.string().min(1),
});

// ==================== Routes ====================

/**
 * GET /api/governance/proposals — List governance proposals with filtering.
 */
governanceRoutes.get('/proposals', zValidator('query', proposalQuerySchema), async (c) => {
    const query = c.req.valid('query');
    const offset = (query.page - 1) * query.limit;

    const where = query.status !== 'all' ? eq(proposals.status, query.status) : undefined;

    const [rows, totalResult] = await Promise.all([
        db.select().from(proposals).where(where).orderBy(desc(proposals.createdAt)).limit(query.limit).offset(offset),
        db.select({ count: count() }).from(proposals).where(where),
    ]);

    const total = totalResult[0]?.count ?? 0;

    return c.json({
        proposals: rows.map((p) => ({
            id: p.id,
            proposalId: p.proposalId,
            proposer: p.proposer,
            title: p.title,
            description: p.description,
            votesFor: p.votesFor.toString(),
            votesAgainst: p.votesAgainst.toString(),
            votesAbstain: p.votesAbstain.toString(),
            status: p.status,
            startBlock: p.startBlock?.toString() ?? null,
            endBlock: p.endBlock?.toString() ?? null,
            createdAt: p.createdAt.toISOString(),
            executedAt: p.executedAt?.toISOString() ?? null,
        })),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
        filter: { status: query.status },
    });
});

/**
 * GET /api/governance/proposals/:id — Get full proposal details.
 */
governanceRoutes.get('/proposals/:id', zValidator('param', proposalIdSchema), async (c) => {
    const { id } = c.req.valid('param');

    // Try UUID first, then proposalId field (hex string)
    const isUuid = /^[0-9a-f]{8}-/i.test(id);
    const condition = isUuid ? eq(proposals.id, id) : eq(proposals.proposalId, id);

    const [proposal] = await db.select().from(proposals).where(condition).limit(1);

    if (!proposal) {
        return c.json({ error: 'Proposal not found' }, 404);
    }

    const totalVotes =
        (proposal.votesFor ?? 0n) + (proposal.votesAgainst ?? 0n) + (proposal.votesAbstain ?? 0n);

    return c.json({
        proposal: {
            id: proposal.id,
            proposalId: proposal.proposalId,
            proposer: proposal.proposer,
            title: proposal.title,
            description: proposal.description,
            votesFor: proposal.votesFor.toString(),
            votesAgainst: proposal.votesAgainst.toString(),
            votesAbstain: proposal.votesAbstain.toString(),
            totalVotes: totalVotes.toString(),
            status: proposal.status,
            startBlock: proposal.startBlock?.toString() ?? null,
            endBlock: proposal.endBlock?.toString() ?? null,
            createdAt: proposal.createdAt.toISOString(),
            executedAt: proposal.executedAt?.toISOString() ?? null,
        },
    });
});

/**
 * GET /api/governance/stats — Governance statistics overview.
 */
governanceRoutes.get('/stats', async (c) => {
    const [totalResult, activeResult, executedResult] = await Promise.all([
        db.select({ count: count() }).from(proposals),
        db.select({ count: count() }).from(proposals).where(eq(proposals.status, 'active')),
        db.select({ count: count() }).from(proposals).where(eq(proposals.status, 'executed')),
    ]);

    return c.json({
        totalProposals: totalResult[0]?.count ?? 0,
        activeProposals: activeResult[0]?.count ?? 0,
        executedProposals: executedResult[0]?.count ?? 0,
        quorumPercentage: 4, // Fixed 4% as configured in HopeGovernor
    });
});

/**
 * GET /api/governance/delegates — Top delegates by voting power.
 *
 * Note: Full delegate tracking requires indexing DelegateChanged events.
 * This endpoint returns an empty list until the delegate indexer is implemented.
 * The frontend should use on-chain `getVotes(address)` calls for individual lookups.
 */
governanceRoutes.get('/delegates', async (c) => {
    return c.json({
        delegates: [],
        totalDelegates: 0,
        note: 'Full delegate tracking requires a DelegateChanged event indexer. Use on-chain getVotes() for individual delegate lookups.',
    });
});
