import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { countDistinct } from 'drizzle-orm';
import { publicClient } from '../config/chain';
import { contracts, HOPE_TOKEN_ABI } from '../config/contracts';
import { formatEther, type Address } from 'viem';
import { db } from '../db';
import { donations } from '../db/schema';

/**
 * Token info route handlers.
 * Provides HOPE token statistics and holder information via live on-chain reads.
 */
export const tokenRoutes = new Hono();

// ==================== Schemas ====================

const addressSchema = z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
});

// ==================== Routes ====================

/**
 * GET /api/token/info — HOPE token basic information (on-chain read).
 */
tokenRoutes.get('/info', async (c) => {
    try {
        const [name, symbol, decimals, totalSupply, maxSupply] = await Promise.all([
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'name',
            }),
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'symbol',
            }),
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'decimals',
            }),
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'totalSupply',
            }),
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'MAX_SUPPLY',
            }),
        ]);

        return c.json({
            name: name as string,
            symbol: symbol as string,
            decimals: Number(decimals),
            totalSupply: (totalSupply as bigint).toString(),
            totalSupplyFormatted: formatEther(totalSupply as bigint),
            maxSupply: (maxSupply as bigint).toString(),
            maxSupplyFormatted: formatEther(maxSupply as bigint),
            contractAddress: contracts.hopeToken,
        });
    } catch {
        // Fallback when contract is not deployed
        return c.json({
            name: 'HopeDAO Token',
            symbol: 'HOPE',
            decimals: 18,
            totalSupply: '0',
            totalSupplyFormatted: '0',
            maxSupply: '100000000000000000000000000',
            maxSupplyFormatted: '100000000',
            contractAddress: contracts.hopeToken,
            note: 'Token contract not reachable — using default values.',
        });
    }
});

/**
 * GET /api/token/balance/:address — Check HOPE balance and voting power for an address.
 */
tokenRoutes.get('/balance/:address', zValidator('param', addressSchema), async (c) => {
    const { address } = c.req.valid('param');
    const addr = address as Address;

    try {
        const [balance, votingPower, delegatee] = await Promise.all([
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'balanceOf',
                args: [addr],
            }),
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'getVotes',
                args: [addr],
            }),
            publicClient.readContract({
                address: contracts.hopeToken,
                abi: HOPE_TOKEN_ABI,
                functionName: 'delegates',
                args: [addr],
            }),
        ]);

        return c.json({
            address,
            balance: (balance as bigint).toString(),
            balanceFormatted: formatEther(balance as bigint),
            votingPower: (votingPower as bigint).toString(),
            votingPowerFormatted: formatEther(votingPower as bigint),
            delegatedTo: delegatee as string,
        });
    } catch {
        return c.json({
            address,
            balance: '0',
            balanceFormatted: '0',
            votingPower: '0',
            votingPowerFormatted: '0',
            delegatedTo: null,
            note: 'Token contract not reachable.',
        });
    }
});

/**
 * GET /api/token/holders — Approximate holder statistics.
 *
 * Provides holder count derived from unique donors in the donations table.
 * Full holder tracking requires Transfer event indexing which is not yet implemented.
 */
tokenRoutes.get('/holders', async (c) => {
    try {
        const [result] = await db
            .select({ uniqueDonors: countDistinct(donations.donor) })
            .from(donations);

        return c.json({
            holders: [],
            totalHolders: result?.uniqueDonors ?? 0,
            note: 'Holder list derived from donation data. Full Transfer event indexing is planned.',
        });
    } catch {
        return c.json({
            holders: [],
            totalHolders: 0,
            note: 'Unable to retrieve holder data.',
        });
    }
});
