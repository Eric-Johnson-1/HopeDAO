import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq, desc, asc, sql, ilike, and, count } from 'drizzle-orm';
import { db } from '../db';
import { campaigns, donations, milestones } from '../db/schema';

/**
 * Campaign CRUD routes.
 * Combines indexed on-chain data (DB cache) with live contract state where needed.
 */
export const campaignRoutes = new Hono();

// ==================== Schemas ====================

const campaignQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    status: z.enum(['all', 'active', 'completed', 'cancelled', 'expired']).default('all'),
    category: z.string().optional(),
    sort: z.enum(['newest', 'trending', 'most-funded', 'ending-soon']).default('trending'),
    search: z.string().optional(),
});

const campaignIdSchema = z.object({
    id: z.string().min(1),
});

const paginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ==================== Routes ====================

/**
 * GET /api/campaigns — List campaigns with filtering, sorting, and pagination.
 */
campaignRoutes.get('/', zValidator('query', campaignQuerySchema), async (c) => {
    const query = c.req.valid('query');
    const offset = (query.page - 1) * query.limit;

    // Build dynamic WHERE conditions
    const conditions = [];

    if (query.status !== 'all') {
        conditions.push(eq(campaigns.status, query.status));
    }

    if (query.category) {
        conditions.push(eq(campaigns.category, query.category));
    }

    if (query.search) {
        conditions.push(ilike(campaigns.title, `%${query.search}%`));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    // Determine sort order
    const orderMap = {
        newest: desc(campaigns.createdAt),
        trending: desc(campaigns.donorCount),
        'most-funded': desc(campaigns.totalRaised),
        'ending-soon': asc(campaigns.deadline),
    } as const;

    // Execute queries in parallel
    const [rows, totalResult] = await Promise.all([
        db
            .select()
            .from(campaigns)
            .where(where)
            .orderBy(orderMap[query.sort])
            .limit(query.limit)
            .offset(offset),
        db.select({ count: count() }).from(campaigns).where(where),
    ]);

    const total = totalResult[0]?.count ?? 0;

    return c.json({
        campaigns: rows.map((row) => ({
            id: row.id,
            onChainId: row.onChainId,
            contractAddress: row.contractAddress,
            creator: row.creator,
            title: row.title,
            description: row.description,
            category: row.category,
            metadataUri: row.metadataUri,
            paymentToken: row.paymentToken,
            goalAmount: row.goalAmount.toString(),
            totalRaised: row.totalRaised.toString(),
            donorCount: row.donorCount,
            status: row.status,
            deadline: row.deadline.toISOString(),
            createdAt: row.createdAt.toISOString(),
            progressBps: row.goalAmount > 0n ? Number((row.totalRaised * 10000n) / row.goalAmount) : 0,
        })),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
        filters: {
            status: query.status,
            category: query.category,
            sort: query.sort,
            search: query.search,
        },
    });
});

/**
 * GET /api/campaigns/:id — Get full campaign details including milestones.
 */
campaignRoutes.get('/:id', zValidator('param', campaignIdSchema), async (c) => {
    const { id } = c.req.valid('param');

    // Try UUID first, then fall back to on-chain ID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const condition = isUuid ? eq(campaigns.id, id) : eq(campaigns.onChainId, Number(id));

    const [campaign] = await db.select().from(campaigns).where(condition).limit(1);

    if (!campaign) {
        return c.json({ error: 'Campaign not found' }, 404);
    }

    // Fetch milestones for this campaign
    const campaignMilestones = await db
        .select()
        .from(milestones)
        .where(eq(milestones.campaignId, campaign.id))
        .orderBy(asc(milestones.milestoneIndex));

    return c.json({
        campaign: {
            id: campaign.id,
            onChainId: campaign.onChainId,
            contractAddress: campaign.contractAddress,
            creator: campaign.creator,
            title: campaign.title,
            description: campaign.description,
            category: campaign.category,
            metadataUri: campaign.metadataUri,
            paymentToken: campaign.paymentToken,
            goalAmount: campaign.goalAmount.toString(),
            totalRaised: campaign.totalRaised.toString(),
            donorCount: campaign.donorCount,
            status: campaign.status,
            deadline: campaign.deadline.toISOString(),
            createdAt: campaign.createdAt.toISOString(),
            updatedAt: campaign.updatedAt.toISOString(),
            blockNumber: campaign.blockNumber?.toString() ?? null,
            transactionHash: campaign.transactionHash,
            progressBps:
                campaign.goalAmount > 0n ? Number((campaign.totalRaised * 10000n) / campaign.goalAmount) : 0,
        },
        milestones: campaignMilestones.map((m) => ({
            id: m.id,
            milestoneIndex: m.milestoneIndex,
            description: m.description,
            targetAmount: m.targetAmount.toString(),
            releasedAmount: m.releasedAmount.toString(),
            status: m.status,
            deadline: m.deadline?.toISOString() ?? null,
            evidenceHash: m.evidenceHash,
        })),
    });
});

/**
 * GET /api/campaigns/:id/donations — Get donation history for a campaign.
 */
campaignRoutes.get(
    '/:id/donations',
    zValidator('param', campaignIdSchema),
    zValidator('query', paginationQuerySchema),
    async (c) => {
        const { id } = c.req.valid('param');
        const query = c.req.valid('query');
        const offset = (query.page - 1) * query.limit;

        // Resolve campaign UUID
        const isUuid = /^[0-9a-f]{8}-/i.test(id);
        const condition = isUuid ? eq(campaigns.id, id) : eq(campaigns.onChainId, Number(id));

        const [campaign] = await db.select({ id: campaigns.id }).from(campaigns).where(condition).limit(1);

        if (!campaign) {
            return c.json({ error: 'Campaign not found' }, 404);
        }

        const [rows, totalResult] = await Promise.all([
            db
                .select()
                .from(donations)
                .where(eq(donations.campaignId, campaign.id))
                .orderBy(desc(donations.createdAt))
                .limit(query.limit)
                .offset(offset),
            db.select({ count: count() }).from(donations).where(eq(donations.campaignId, campaign.id)),
        ]);

        const total = totalResult[0]?.count ?? 0;

        return c.json({
            donations: rows.map((d) => ({
                id: d.id,
                donor: d.donor,
                amount: d.amount.toString(),
                token: d.token,
                transactionHash: d.transactionHash,
                createdAt: d.createdAt.toISOString(),
            })),
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        });
    },
);

/**
 * GET /api/campaigns/:id/milestones — Get milestone status for a campaign.
 */
campaignRoutes.get('/:id/milestones', zValidator('param', campaignIdSchema), async (c) => {
    const { id } = c.req.valid('param');

    const isUuid = /^[0-9a-f]{8}-/i.test(id);
    const condition = isUuid ? eq(campaigns.id, id) : eq(campaigns.onChainId, Number(id));

    const [campaign] = await db.select({ id: campaigns.id }).from(campaigns).where(condition).limit(1);

    if (!campaign) {
        return c.json({ error: 'Campaign not found' }, 404);
    }

    const rows = await db
        .select()
        .from(milestones)
        .where(eq(milestones.campaignId, campaign.id))
        .orderBy(asc(milestones.milestoneIndex));

    return c.json({
        milestones: rows.map((m) => ({
            id: m.id,
            milestoneIndex: m.milestoneIndex,
            description: m.description,
            targetAmount: m.targetAmount.toString(),
            releasedAmount: m.releasedAmount.toString(),
            status: m.status,
            deadline: m.deadline?.toISOString() ?? null,
            evidenceHash: m.evidenceHash,
        })),
        campaignId: id,
    });
});
