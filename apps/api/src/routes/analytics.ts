import { Hono } from 'hono';
import { sql, count, sum } from 'drizzle-orm';
import { db } from '../db';
import { campaigns, donations } from '../db/schema';
import { publicClient } from '../config/chain';
import { contracts, TREASURY_ABI } from '../config/contracts';
import { formatEther } from 'viem';

/**
 * Platform analytics route handlers.
 * Aggregates data from indexed on-chain events stored in the database.
 */
export const analyticsRoutes = new Hono();

// ==================== Routes ====================

/**
 * GET /api/analytics/overview — Platform-wide statistics.
 */
analyticsRoutes.get('/overview', async (c) => {
    const [
        campaignsResult,
        activeCampaignsResult,
        completedCampaignsResult,
        donationsResult,
        donorsResult,
    ] = await Promise.all([
        db.select({ totalRaised: sum(campaigns.totalRaised) }).from(campaigns),
        db
            .select({ count: count() })
            .from(campaigns)
            .where(sql`${campaigns.status} = 'active'`),
        db
            .select({ count: count() })
            .from(campaigns)
            .where(sql`${campaigns.status} = 'completed'`),
        db.select({ count: count(), totalAmount: sum(donations.amount) }).from(donations),
        db.select({ count: sql<number>`count(DISTINCT ${donations.donor})` }).from(donations),
    ]);

    const totalRaised = campaignsResult[0]?.totalRaised ?? '0';
    const totalDonationsCount = donationsResult[0]?.count ?? 0;
    const totalDonationsAmount = donationsResult[0]?.totalAmount ?? '0';

    return c.json({
        totalRaisedWei: totalRaised.toString(),
        activeCampaigns: activeCampaignsResult[0]?.count ?? 0,
        completedCampaigns: completedCampaignsResult[0]?.count ?? 0,
        totalDonors: donorsResult[0]?.count ?? 0,
        totalDonations: totalDonationsCount,
        averageDonation:
            totalDonationsCount > 0
                ? (BigInt(totalDonationsAmount) / BigInt(totalDonationsCount)).toString()
                : '0',
        timestamp: new Date().toISOString(),
    });
});

/**
 * GET /api/analytics/donations/monthly — Monthly donation volume for charts.
 */
analyticsRoutes.get('/donations/monthly', async (c) => {
    const rows = await db
        .select({
            month: sql<string>`to_char(${donations.createdAt}, 'YYYY-MM')`,
            totalWei: sum(donations.amount),
            count: count(),
        })
        .from(donations)
        .groupBy(sql`to_char(${donations.createdAt}, 'YYYY-MM')`)
        .orderBy(sql`to_char(${donations.createdAt}, 'YYYY-MM')`);

    return c.json({
        months: rows.map((r) => ({
            month: r.month,
            totalWei: (r.totalWei ?? '0').toString(),
            count: r.count,
        })),
    });
});

/**
 * GET /api/analytics/categories — Donation breakdown by category.
 */
analyticsRoutes.get('/categories', async (c) => {
    const rows = await db
        .select({
            category: campaigns.category,
            campaignCount: count(),
            raisedWei: sum(campaigns.totalRaised),
        })
        .from(campaigns)
        .groupBy(campaigns.category)
        .orderBy(sql`${sum(campaigns.totalRaised)} DESC`);

    // Calculate total for percentage
    const totalRaised = rows.reduce((acc, r) => acc + BigInt(r.raisedWei ?? '0'), 0n);

    return c.json({
        categories: rows.map((r) => ({
            name: r.category ?? 'Uncategorized',
            campaigns: r.campaignCount,
            raisedWei: (r.raisedWei ?? '0').toString(),
            percentage: totalRaised > 0n ? Number((BigInt(r.raisedWei ?? '0') * 100n) / totalRaised) : 0,
        })),
    });
});

/**
 * GET /api/analytics/top-campaigns — Highest-funded campaigns.
 */
analyticsRoutes.get('/top-campaigns', async (c) => {
    const rows = await db
        .select({
            id: campaigns.id,
            title: campaigns.title,
            creator: campaigns.creator,
            totalRaised: campaigns.totalRaised,
            goalAmount: campaigns.goalAmount,
            donorCount: campaigns.donorCount,
            status: campaigns.status,
        })
        .from(campaigns)
        .orderBy(sql`${campaigns.totalRaised} DESC`)
        .limit(10);

    return c.json({
        campaigns: rows.map((r) => ({
            id: r.id,
            title: r.title,
            creator: r.creator,
            totalRaised: r.totalRaised.toString(),
            goalAmount: r.goalAmount.toString(),
            donorCount: r.donorCount,
            status: r.status,
            progressBps: r.goalAmount > 0n ? Number((r.totalRaised * 10000n) / r.goalAmount) : 0,
        })),
    });
});

/**
 * GET /api/analytics/treasury — Treasury health and fund flow (live on-chain read).
 */
analyticsRoutes.get('/treasury', async (c) => {
    try {
        const [balance, dailyLimit, paused, totalMatching] = await Promise.all([
            publicClient.getBalance({ address: contracts.treasury }),
            publicClient.readContract({
                address: contracts.treasury,
                abi: TREASURY_ABI,
                functionName: 'dailyLimit',
            }),
            publicClient.readContract({
                address: contracts.treasury,
                abi: TREASURY_ABI,
                functionName: 'paused',
            }),
            publicClient.readContract({
                address: contracts.treasury,
                abi: TREASURY_ABI,
                functionName: 'totalMatchingDistributed',
            }),
        ]);

        return c.json({
            balanceWei: balance.toString(),
            balanceFormatted: formatEther(balance),
            dailyLimitWei: (dailyLimit as bigint).toString(),
            dailyLimitFormatted: formatEther(dailyLimit as bigint),
            totalMatchingDistributed: (totalMatching as bigint).toString(),
            paused: paused as boolean,
        });
    } catch (error) {
        // If contract is not deployed or RPC is unavailable, return defaults
        return c.json({
            balanceWei: '0',
            balanceFormatted: '0',
            dailyLimitWei: '0',
            dailyLimitFormatted: '0',
            totalMatchingDistributed: '0',
            paused: false,
            note: 'Treasury contract not reachable — check RPC and contract address configuration.',
        });
    }
});
