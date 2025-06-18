'use client';

import { http } from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';
import { getDefaultConfig } from '@rainbow-me/rainbowkit';

/**
 * Wagmi configuration for the HopeDAO platform.
 * Supports Base (production) and Base Sepolia (testing).
 */
export const wagmiConfig = getDefaultConfig({
    appName: 'HopeDAO',
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo-project-id',
    chains: [baseSepolia, base],
    transports: {
        [baseSepolia.id]: http(
            process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org',
        ),
        [base.id]: http(
            process.env.NEXT_PUBLIC_BASE_RPC_URL || 'https://mainnet.base.org',
        ),
    },
    ssr: true,
});

/**
 * Contract addresses for each supported chain.
 * Reads from NEXT_PUBLIC_ env vars with zero-address fallbacks.
 */
export const CONTRACT_ADDRESSES = {
    [baseSepolia.id]: {
        hopeToken: (process.env.NEXT_PUBLIC_HOPE_TOKEN_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        campaignFactory: (process.env.NEXT_PUBLIC_CAMPAIGN_FACTORY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        treasury: (process.env.NEXT_PUBLIC_TREASURY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        governor: (process.env.NEXT_PUBLIC_GOVERNOR_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        timelock: (process.env.NEXT_PUBLIC_TIMELOCK_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        donationReceipt: (process.env.NEXT_PUBLIC_DONATION_RECEIPT_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        verifierRegistry: (process.env.NEXT_PUBLIC_VERIFIER_REGISTRY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        accountFactory: (process.env.NEXT_PUBLIC_ACCOUNT_FACTORY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        paymaster: (process.env.NEXT_PUBLIC_PAYMASTER_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
    },
    [base.id]: {
        hopeToken: (process.env.NEXT_PUBLIC_HOPE_TOKEN_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        campaignFactory: (process.env.NEXT_PUBLIC_CAMPAIGN_FACTORY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        treasury: (process.env.NEXT_PUBLIC_TREASURY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        governor: (process.env.NEXT_PUBLIC_GOVERNOR_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        timelock: (process.env.NEXT_PUBLIC_TIMELOCK_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        donationReceipt: (process.env.NEXT_PUBLIC_DONATION_RECEIPT_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        verifierRegistry: (process.env.NEXT_PUBLIC_VERIFIER_REGISTRY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        accountFactory: (process.env.NEXT_PUBLIC_ACCOUNT_FACTORY_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
        paymaster: (process.env.NEXT_PUBLIC_PAYMASTER_ADDRESS || '0x0000000000000000000000000000000000000000') as `0x${string}`,
    },
} as const;

/**
 * Get contract addresses for a given chain ID.
 */
export function getContractAddresses(chainId: number) {
    return CONTRACT_ADDRESSES[chainId as keyof typeof CONTRACT_ADDRESSES];
}
