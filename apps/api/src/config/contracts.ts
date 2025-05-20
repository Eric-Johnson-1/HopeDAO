import { type Address } from 'viem';
import { env } from './env';

/**
 * Contract addresses resolved from environment variables.
 * These point to the deployed contracts on the configured chain.
 */
export const contracts = {
    hopeToken: env.HOPE_TOKEN_ADDRESS as Address,
    campaignFactory: env.CAMPAIGN_FACTORY_ADDRESS as Address,
    treasury: env.TREASURY_ADDRESS as Address,
    governor: env.GOVERNOR_ADDRESS as Address,
    verifierRegistry: env.VERIFIER_REGISTRY_ADDRESS as Address,
    donationReceipt: env.DONATION_RECEIPT_ADDRESS as Address,
} as const;

// ==================== ABIs (Minimal — only what the API needs to read) ====================

/** HopeToken — read-only ABI subset for API use. */
export const HOPE_TOKEN_ABI = [
    {
        type: 'function',
        name: 'name',
        inputs: [],
        outputs: [{ type: 'string' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'symbol',
        inputs: [],
        outputs: [{ type: 'string' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'decimals',
        inputs: [],
        outputs: [{ type: 'uint8' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'totalSupply',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'MAX_SUPPLY',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'balanceOf',
        inputs: [{ name: 'account', type: 'address' }],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'getVotes',
        inputs: [{ name: 'account', type: 'address' }],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'delegates',
        inputs: [{ name: 'account', type: 'address' }],
        outputs: [{ type: 'address' }],
        stateMutability: 'view',
    },
] as const;

/** CampaignFactory — read-only ABI subset. */
export const CAMPAIGN_FACTORY_ABI = [
    {
        type: 'function',
        name: 'getCampaignCount',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'campaigns',
        inputs: [{ name: '', type: 'uint256' }],
        outputs: [{ type: 'address' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'feeRate',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'event',
        name: 'CampaignCreated',
        inputs: [
            { name: 'campaignId', type: 'uint256', indexed: true },
            { name: 'campaign', type: 'address', indexed: true },
            { name: 'creator', type: 'address', indexed: true },
        ],
    },
] as const;

/** Campaign — read-only ABI subset for individual campaign reads. */
export const CAMPAIGN_ABI = [
    {
        type: 'function',
        name: 'creator',
        inputs: [],
        outputs: [{ type: 'address' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'goalAmount',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'totalRaised',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'deadline',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'status',
        inputs: [],
        outputs: [{ type: 'uint8' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'donorCount',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'metadataURI',
        inputs: [],
        outputs: [{ type: 'string' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'progressBps',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'remainingAmount',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'getMilestoneCount',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'event',
        name: 'DonationReceived',
        inputs: [
            { name: 'donor', type: 'address', indexed: true },
            { name: 'token', type: 'address', indexed: true },
            { name: 'amount', type: 'uint256', indexed: false },
        ],
    },
] as const;

/** Treasury — read-only ABI subset. */
export const TREASURY_ABI = [
    {
        type: 'function',
        name: 'dailyLimit',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'totalMatchingDistributed',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'paused',
        inputs: [],
        outputs: [{ type: 'bool' }],
        stateMutability: 'view',
    },
] as const;

/** VerifierRegistry — read-only ABI subset. */
export const VERIFIER_REGISTRY_ABI = [
    {
        type: 'function',
        name: 'activeVerifierCount',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'totalStaked',
        inputs: [],
        outputs: [{ type: 'uint256' }],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'verifiers',
        inputs: [{ name: '', type: 'address' }],
        outputs: [
            { name: 'staked', type: 'uint256' },
            { name: 'reputation', type: 'uint256' },
            { name: 'totalVerified', type: 'uint256' },
            { name: 'correctCount', type: 'uint256' },
            { name: 'joinedAt', type: 'uint64' },
            { name: 'unstakeRequestAt', type: 'uint64' },
            { name: 'isActive', type: 'bool' },
        ],
        stateMutability: 'view',
    },
    {
        type: 'function',
        name: 'getActiveVerifiers',
        inputs: [],
        outputs: [{ type: 'address[]' }],
        stateMutability: 'view',
    },
] as const;
