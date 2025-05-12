import { createPublicClient, http, type PublicClient, type Chain } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { env } from './env';

/**
 * Chain configuration based on CHAIN_ID environment variable.
 */
const CHAIN_MAP: Record<number, { chain: Chain; rpcUrl: string }> = {
    [baseSepolia.id]: { chain: baseSepolia, rpcUrl: env.BASE_SEPOLIA_RPC_URL },
    [base.id]: { chain: base, rpcUrl: env.BASE_RPC_URL },
};

const chainConfig = CHAIN_MAP[env.CHAIN_ID];

if (!chainConfig) {
    console.error(`❌ Unsupported CHAIN_ID: ${env.CHAIN_ID}. Supported: ${Object.keys(CHAIN_MAP).join(', ')}`);
    process.exit(1);
}

/**
 * Viem public client for read-only blockchain interactions.
 * Used by API routes to read on-chain state (token balances, campaign data, etc.).
 */
export const publicClient: PublicClient = createPublicClient({
    chain: chainConfig.chain,
    transport: http(chainConfig.rpcUrl),
    batch: {
        multicall: true, // Enable multicall batching for efficiency
    },
});

/** The active chain for the API. */
export const activeChain = chainConfig.chain;

/** Block explorer URL for constructing transaction links. */
export const explorerUrl = chainConfig.chain.blockExplorers?.default.url ?? 'https://basescan.org';
