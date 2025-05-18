import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq, desc, count } from 'drizzle-orm';
import { db } from '../db';
import { verifiers } from '../db/schema';
import { publicClient } from '../config/chain';
import { contracts, VERIFIER_REGISTRY_ABI } from '../config/contracts';
import { type Address, formatEther } from 'viem';

/**
 * Verifier registry route handlers.
 * Reads from the indexed DB cache and supplements with on-chain data when needed.
 */
export const verifierRoutes = new Hono();

// ==================== Schemas ====================

const addressSchema = z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
});

// ==================== Routes ====================

/**
 * GET /api/verifiers — List all registered verifiers with stats.
 */
verifierRoutes.get('/', async (c) => {
    const [rows, totalResult, activeResult] = await Promise.all([
        db.select().from(verifiers).orderBy(desc(verifiers.reputation)).limit(100),
        db.select({ count: count() }).from(verifiers),
        db.select({ count: count() }).from(verifiers).where(eq(verifiers.isActive, true)),
    ]);

    // Try to read total staked from chain
    let totalStaked = '0';
    try {
        const staked = await publicClient.readContract({
            address: contracts.verifierRegistry,
            abi: VERIFIER_REGISTRY_ABI,
            functionName: 'totalStaked',
        });
        totalStaked = (staked as bigint).toString();
    } catch {
        // Sum from DB as fallback
        const dbStaked = rows.reduce((acc, v) => acc + v.stakeAmount, 0n);
        totalStaked = dbStaked.toString();
    }

    return c.json({
        verifiers: rows.map((v) => ({
            address: v.address,
            stakeAmount: v.stakeAmount.toString(),
            stakeFormatted: formatEther(v.stakeAmount),
            reputation: v.reputation,
            isActive: v.isActive,
            totalVerified: v.totalVerified,
            totalSlashed: v.totalSlashed,
            registeredAt: v.registeredAt.toISOString(),
        })),
        totalCount: totalResult[0]?.count ?? 0,
        activeCount: activeResult[0]?.count ?? 0,
        totalStaked,
        totalStakedFormatted: formatEther(BigInt(totalStaked)),
    });
});

/**
 * GET /api/verifiers/leaderboard — Top verifiers by reputation.
 */
verifierRoutes.get('/leaderboard', async (c) => {
    const rows = await db
        .select()
        .from(verifiers)
        .where(eq(verifiers.isActive, true))
        .orderBy(desc(verifiers.reputation))
        .limit(20);

    const totalResult = await db.select({ count: count() }).from(verifiers);

    return c.json({
        leaderboard: rows.map((v, index) => ({
            rank: index + 1,
            address: v.address,
            reputation: v.reputation,
            totalVerified: v.totalVerified,
            stakeAmount: v.stakeAmount.toString(),
            stakeFormatted: formatEther(v.stakeAmount),
        })),
        totalVerifiers: totalResult[0]?.count ?? 0,
    });
});

/**
 * GET /api/verifiers/:address — Get a specific verifier's details.
 * Reads from DB first, supplements with live on-chain data.
 */
verifierRoutes.get('/:address', zValidator('param', addressSchema), async (c) => {
    const { address } = c.req.valid('param');

    // Check indexed DB first
    const [dbVerifier] = await db
        .select()
        .from(verifiers)
        .where(eq(verifiers.address, address.toLowerCase()))
        .limit(1);

    if (dbVerifier) {
        return c.json({
            address: dbVerifier.address,
            isActive: dbVerifier.isActive,
            stakeAmount: dbVerifier.stakeAmount.toString(),
            stakeFormatted: formatEther(dbVerifier.stakeAmount),
            reputation: dbVerifier.reputation,
            totalVerified: dbVerifier.totalVerified,
            totalSlashed: dbVerifier.totalSlashed,
            registeredAt: dbVerifier.registeredAt.toISOString(),
            updatedAt: dbVerifier.updatedAt.toISOString(),
        });
    }

    // Fall back to on-chain read
    try {
        const result = await publicClient.readContract({
            address: contracts.verifierRegistry,
            abi: VERIFIER_REGISTRY_ABI,
            functionName: 'verifiers',
            args: [address as Address],
        });

        // The verifiers mapping returns a tuple
        const [staked, reputation, totalVerified, , , , isActive] = result as [
            bigint,
            bigint,
            bigint,
            bigint,
            bigint,
            bigint,
            boolean,
        ];

        if (!isActive && staked === 0n) {
            return c.json({ error: 'Verifier not found' }, 404);
        }

        return c.json({
            address,
            isActive,
            stakeAmount: staked.toString(),
            stakeFormatted: formatEther(staked),
            reputation: Number(reputation),
            totalVerified: Number(totalVerified),
            source: 'on-chain',
        });
    } catch {
        return c.json({ error: 'Verifier not found' }, 404);
    }
});
