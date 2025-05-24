import { type Log, parseAbiItem, formatEther, type Address } from 'viem';
import { publicClient } from '../config/chain';
import { contracts, CAMPAIGN_FACTORY_ABI, CAMPAIGN_ABI } from '../config/contracts';
import { db } from '../db';
import { campaigns, donations, proposals } from '../db/schema';
import { eq, sql } from 'drizzle-orm';

/**
 * On-chain Event Indexer
 *
 * Polls the blockchain for new events and indexes them into the PostgreSQL database.
 * This provides the data layer that the API routes query against.
 *
 * Indexed events:
 *   - CampaignFactory.CampaignCreated → campaigns table
 *   - Campaign.DonationReceived → donations table
 *   - HopeGovernor.ProposalCreated → proposals table
 *
 * Architecture notes:
 *   - Uses a polling approach (getLogs) rather than WebSocket subscriptions
 *     for reliability and crash recovery
 *   - Stores the last processed block number to resume from
 *   - Designed to be idempotent (safe to re-process blocks)
 *   - Atomic totalRaised/donorCount updates to avoid race conditions
 */

/** Polling interval in milliseconds. */
const POLL_INTERVAL_MS = 12_000; // ~1 Base block

/** How many blocks to process per batch (avoids RPC rate limits). */
const BLOCK_BATCH_SIZE = 2000n;

/** In-memory tracking of last processed block. */
let lastProcessedBlock = 0n;

// ==================== Event Signatures ====================

const CAMPAIGN_CREATED_EVENT = parseAbiItem(
    'event CampaignCreated(uint256 indexed campaignId, address indexed campaign, address indexed creator)',
);

const DONATION_RECEIVED_EVENT = parseAbiItem(
    'event DonationReceived(address indexed donor, address indexed token, uint256 amount)',
);

const PROPOSAL_CREATED_EVENT = parseAbiItem(
    'event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)',
);

// ==================== IPFS Metadata Resolver ====================

/**
 * Attempt to fetch and parse IPFS metadata for a campaign.
 * Returns { title, description, category } or null on failure.
 */
async function resolveIpfsMetadata(
    metadataUri: string,
): Promise<{ title?: string; description?: string; category?: string } | null> {
    if (!metadataUri) return null;

    try {
        // Convert IPFS URI to HTTP gateway URL
        let url = metadataUri;
        if (url.startsWith('ipfs://')) {
            url = `https://gateway.pinata.cloud/ipfs/${url.slice(7)}`;
        } else if (!url.startsWith('http')) {
            return null; // Unknown protocol
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timeout);

        if (!response.ok) return null;

        const json = await response.json();
        return {
            title: json.name || json.title,
            description: json.description,
            category: json.category,
        };
    } catch {
        return null;
    }
}

// ==================== Core Indexer Logic ====================

/**
 * Index CampaignCreated events from the CampaignFactory contract.
 */
async function indexCampaignCreatedEvents(fromBlock: bigint, toBlock: bigint): Promise<number> {
    const logs = await publicClient.getLogs({
        address: contracts.campaignFactory,
        event: CAMPAIGN_CREATED_EVENT,
        fromBlock,
        toBlock,
    });

    let indexed = 0;
    for (const log of logs) {
        const { campaignId, campaign, creator } = log.args as {
            campaignId: bigint;
            campaign: Address;
            creator: Address;
        };

        // Read campaign metadata from chain
        let metadataURI = '';
        let goalAmount = 0n;
        let deadline = new Date();

        try {
            const [uri, goal, dl] = await Promise.all([
                publicClient.readContract({
                    address: campaign,
                    abi: CAMPAIGN_ABI,
                    functionName: 'metadataURI',
                }),
                publicClient.readContract({
                    address: campaign,
                    abi: CAMPAIGN_ABI,
                    functionName: 'goalAmount',
                }),
                publicClient.readContract({
                    address: campaign,
                    abi: CAMPAIGN_ABI,
                    functionName: 'deadline',
                }),
            ]);
            metadataURI = uri as string;
            goalAmount = goal as bigint;
            deadline = new Date(Number(dl as bigint) * 1000);
        } catch {
            console.warn(`⚠️  Failed to read on-chain data for campaign ${campaign}`);
        }

        // Resolve IPFS metadata for human-readable title/description
        const metadata = await resolveIpfsMetadata(metadataURI);
        const title = metadata?.title || `Campaign #${campaignId}`;
        const description = metadata?.description || null;
        const category = metadata?.category || null;

        // Upsert into database (idempotent — safe to re-process)
        await db
            .insert(campaigns)
            .values({
                onChainId: Number(campaignId),
                contractAddress: campaign.toLowerCase(),
                creator: creator.toLowerCase(),
                title,
                description,
                category,
                metadataUri: metadataURI,
                goalAmount,
                deadline,
                blockNumber: log.blockNumber,
                transactionHash: log.transactionHash,
            })
            .onConflictDoNothing({ target: campaigns.onChainId });

        indexed++;
    }

    return indexed;
}

/**
 * Index DonationReceived events from all known campaign contracts.
 * Uses atomic SQL update for totalRaised/donorCount to avoid race conditions.
 */
async function indexDonationEvents(fromBlock: bigint, toBlock: bigint): Promise<number> {
    // Get all known campaign contract addresses from DB
    const knownCampaigns = await db
        .select({ id: campaigns.id, contractAddress: campaigns.contractAddress })
        .from(campaigns);

    if (knownCampaigns.length === 0) return 0;

    let indexed = 0;

    for (const campaign of knownCampaigns) {
        try {
            const logs = await publicClient.getLogs({
                address: campaign.contractAddress as Address,
                event: DONATION_RECEIVED_EVENT,
                fromBlock,
                toBlock,
            });

            for (const log of logs) {
                const { donor, token, amount } = log.args as {
                    donor: Address;
                    token: Address;
                    amount: bigint;
                };

                // Insert with unique constraint on (transactionHash, logIndex) for dedup
                // If the donation already exists, onConflictDoNothing will skip the insert.
                // We detect success by wrapping in a transaction and checking if the row was created.
                let inserted = false;
                try {
                    const existing = await db
                        .select({ id: donations.id })
                        .from(donations)
                        .where(
                            sql`${donations.transactionHash} = ${log.transactionHash!} AND ${donations.logIndex} = ${log.logIndex}`,
                        )
                        .limit(1);

                    if (existing.length === 0) {
                        await db.insert(donations).values({
                            campaignId: campaign.id,
                            donor: donor.toLowerCase(),
                            amount,
                            token:
                                token === '0x0000000000000000000000000000000000000000'
                                    ? null
                                    : token.toLowerCase(),
                            transactionHash: log.transactionHash!,
                            logIndex: log.logIndex,
                            blockNumber: log.blockNumber,
                        });
                        inserted = true;
                    }
                } catch {
                    // Unique constraint violation = duplicate, safe to ignore
                }

                // Only update campaign stats if the donation was actually inserted (not a duplicate)
                if (inserted) {
                    // Atomic update — avoids race conditions
                    await db
                        .update(campaigns)
                        .set({
                            totalRaised: sql`${campaigns.totalRaised} + ${amount}`,
                            donorCount: sql`${campaigns.donorCount} + 1`,
                            updatedAt: new Date(),
                        })
                        .where(eq(campaigns.id, campaign.id));

                    indexed++;
                }
            }
        } catch {
            // Skip campaigns that fail — may be on a different chain or destroyed
        }
    }

    return indexed;
}

/**
 * Index ProposalCreated events from the HopeGovernor contract.
 */
async function indexProposalCreatedEvents(fromBlock: bigint, toBlock: bigint): Promise<number> {
    try {
        const logs = await publicClient.getLogs({
            address: contracts.governor,
            event: PROPOSAL_CREATED_EVENT,
            fromBlock,
            toBlock,
        });

        let indexed = 0;

        for (const log of logs) {
            const args = log.args as {
                proposalId: bigint;
                proposer: Address;
                targets: Address[];
                values: bigint[];
                signatures: string[];
                calldatas: `0x${string}`[];
                voteStart: bigint;
                voteEnd: bigint;
                description: string;
            };

            // Extract title from description (first line by convention)
            const descriptionLines = (args.description || '').split('\n');
            const title = descriptionLines[0]?.replace(/^#+\s*/, '').trim() || 'Untitled Proposal';
            const fullDescription = descriptionLines.slice(1).join('\n').trim() || args.description;

            await db
                .insert(proposals)
                .values({
                    proposalId: args.proposalId.toString(),
                    proposer: args.proposer.toLowerCase(),
                    title,
                    description: fullDescription,
                    status: 'active',
                    startBlock: args.voteStart,
                    endBlock: args.voteEnd,
                })
                .onConflictDoNothing({ target: proposals.proposalId });

            indexed++;
        }

        return indexed;
    } catch {
        // Governor may not be deployed or accessible
        return 0;
    }
}

// ==================== Orchestrator ====================

/**
 * Single indexing pass — process a range of blocks.
 */
async function indexBlockRange(fromBlock: bigint, toBlock: bigint): Promise<void> {
    const [campaignCount, donationCount, proposalCount] = await Promise.all([
        indexCampaignCreatedEvents(fromBlock, toBlock),
        indexDonationEvents(fromBlock, toBlock),
        indexProposalCreatedEvents(fromBlock, toBlock),
    ]);

    if (campaignCount > 0 || donationCount > 0 || proposalCount > 0) {
        console.log(
            `📦 Indexed blocks ${fromBlock}-${toBlock}: ` +
                `${campaignCount} campaigns, ${donationCount} donations, ${proposalCount} proposals`,
        );
    }
}

/**
 * Main polling loop — continuously polls the blockchain for new events.
 */
async function pollLoop(): Promise<void> {
    try {
        const currentBlock = await publicClient.getBlockNumber();

        if (lastProcessedBlock === 0n) {
            // Start from a recent block on first run (avoid scanning entire chain history)
            lastProcessedBlock = currentBlock > 10000n ? currentBlock - 10000n : 0n;
            console.log(`🔍 Indexer starting from block ${lastProcessedBlock}`);
        }

        if (currentBlock <= lastProcessedBlock) return;

        // Process in batches to avoid RPC rate limits
        let from = lastProcessedBlock + 1n;
        while (from <= currentBlock) {
            const to = from + BLOCK_BATCH_SIZE > currentBlock ? currentBlock : from + BLOCK_BATCH_SIZE;
            await indexBlockRange(from, to);
            from = to + 1n;
        }

        lastProcessedBlock = currentBlock;
    } catch (error) {
        console.error('❌ Indexer error:', error instanceof Error ? error.message : error);
    }
}

/**
 * Start the event indexer.
 * Call this from the API server startup to begin background indexing.
 */
export function startIndexer(): void {
    console.log('🔄 Event indexer starting...');

    // Run immediately, then on interval
    pollLoop().then(() => {
        setInterval(pollLoop, POLL_INTERVAL_MS);
        console.log(`🔄 Event indexer polling every ${POLL_INTERVAL_MS / 1000}s`);
    });
}
