import { pgTable, text, timestamp, integer, bigint, boolean, pgEnum, uuid, index, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ==================== Enums ====================

export const campaignStatusEnum = pgEnum('campaign_status', [
    'pending_review',
    'active',
    'milestone_review',
    'completed',
    'cancelled',
    'expired',
]);

export const milestoneStatusEnum = pgEnum('milestone_status', [
    'pending',
    'in_progress',
    'under_review',
    'approved',
    'rejected',
]);

// ==================== Tables ====================

/**
 * Campaigns table — caches on-chain campaign data for fast querying.
 * Primary source of truth is the blockchain; this is an indexed cache.
 */
export const campaigns = pgTable(
    'campaigns',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        onChainId: integer('on_chain_id').notNull().unique(),
        contractAddress: varchar('contract_address', { length: 42 }).notNull(),
        creator: varchar('creator', { length: 42 }).notNull(),
        title: text('title').notNull(),
        description: text('description'),
        category: varchar('category', { length: 50 }),
        metadataUri: text('metadata_uri'),
        paymentToken: varchar('payment_token', { length: 42 }),
        goalAmount: bigint('goal_amount', { mode: 'bigint' }).notNull(),
        totalRaised: bigint('total_raised', { mode: 'bigint' }).notNull().default(sql`0`),
        donorCount: integer('donor_count').notNull().default(0),
        status: campaignStatusEnum('status').notNull().default('pending_review'),
        deadline: timestamp('deadline').notNull(),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
        blockNumber: bigint('block_number', { mode: 'bigint' }),
        transactionHash: varchar('transaction_hash', { length: 66 }),
    },
    (table) => [
        index('idx_campaigns_status').on(table.status),
        index('idx_campaigns_creator').on(table.creator),
        index('idx_campaigns_category').on(table.category),
        index('idx_campaigns_on_chain_id').on(table.onChainId),
    ],
);

/**
 * Milestones table — tracks milestone progress per campaign.
 */
export const milestones = pgTable(
    'milestones',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        campaignId: uuid('campaign_id')
            .notNull()
            .references(() => campaigns.id, { onDelete: 'cascade' }),
        milestoneIndex: integer('milestone_index').notNull(),
        description: text('description'),
        targetAmount: bigint('target_amount', { mode: 'bigint' }).notNull(),
        releasedAmount: bigint('released_amount', { mode: 'bigint' }).notNull().default(sql`0`),
        status: milestoneStatusEnum('status').notNull().default('pending'),
        deadline: timestamp('deadline'),
        evidenceHash: varchar('evidence_hash', { length: 66 }),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => [
        index('idx_milestones_campaign').on(table.campaignId),
    ],
);

/**
 * Donations table — records individual donations for analytics and display.
 */
export const donations = pgTable(
    'donations',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        campaignId: uuid('campaign_id')
            .notNull()
            .references(() => campaigns.id, { onDelete: 'cascade' }),
        donor: varchar('donor', { length: 42 }).notNull(),
        amount: bigint('amount', { mode: 'bigint' }).notNull(),
        token: varchar('token', { length: 42 }), // null = ETH
        transactionHash: varchar('transaction_hash', { length: 66 }).notNull(),
        /** Log index within the transaction (needed for unique dedup with multiple events per tx). */
        logIndex: integer('log_index'),
        blockNumber: bigint('block_number', { mode: 'bigint' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => [
        uniqueIndex('idx_donations_tx_log').on(table.transactionHash, table.logIndex),
        index('idx_donations_campaign').on(table.campaignId),
        index('idx_donations_donor').on(table.donor),
    ],
);

/**
 * Governance proposals table — indexed from HopeGovernor events.
 */
export const proposals = pgTable(
    'proposals',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        proposalId: varchar('proposal_id', { length: 78 }).notNull().unique(), // uint256 as hex
        proposer: varchar('proposer', { length: 42 }).notNull(),
        title: text('title'),
        description: text('description'),
        votesFor: bigint('votes_for', { mode: 'bigint' }).notNull().default(sql`0`),
        votesAgainst: bigint('votes_against', { mode: 'bigint' }).notNull().default(sql`0`),
        votesAbstain: bigint('votes_abstain', { mode: 'bigint' }).notNull().default(sql`0`),
        status: varchar('status', { length: 20 }).notNull().default('pending'),
        startBlock: bigint('start_block', { mode: 'bigint' }),
        endBlock: bigint('end_block', { mode: 'bigint' }),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        executedAt: timestamp('executed_at'),
    },
    (table) => [
        index('idx_proposals_status').on(table.status),
        index('idx_proposals_proposer').on(table.proposer),
    ],
);

// ==================== Notification Status ====================

export const notificationTypeEnum = pgEnum('notification_type', [
    'donation_received',
    'milestone_approved',
    'milestone_rejected',
    'campaign_approved',
    'campaign_flagged',
    'proposal_created',
    'vote_reminder',
    'system',
]);

// ==================== Users ====================

/**
 * Users table — stores user profiles, preferences, and smart account mapping.
 * Per 项目文档 §10.2: users — 用户档案、偏好设置
 */
export const users = pgTable(
    'users',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        address: varchar('address', { length: 42 }).notNull().unique(),
        /** ERC-4337 smart account address (if different from EOA). */
        smartAccountAddress: varchar('smart_account_address', { length: 42 }),
        displayName: varchar('display_name', { length: 100 }),
        avatarUrl: text('avatar_url'),
        email: varchar('email', { length: 255 }),
        /** Whether user has completed onboarding flow. */
        onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
        /** Total lifetime donation amount in wei. */
        totalDonated: bigint('total_donated', { mode: 'bigint' }).notNull().default(sql`0`),
        /** Total campaigns created. */
        campaignsCreated: integer('campaigns_created').notNull().default(0),
        createdAt: timestamp('created_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => [
        index('idx_users_address').on(table.address),
        index('idx_users_smart_account').on(table.smartAccountAddress),
    ],
);

// ==================== Verifiers ====================

/**
 * Verifiers table — cached verifier registry data.
 * Per 项目文档 §6.3: verifier staking, reputation, verification count.
 */
export const verifiers = pgTable(
    'verifiers',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        address: varchar('address', { length: 42 }).notNull().unique(),
        /** Staked HOPE amount in wei. */
        stakeAmount: bigint('stake_amount', { mode: 'bigint' }).notNull(),
        /** Reputation score (0 - 10,000). */
        reputation: integer('reputation').notNull().default(0),
        /** Active verification node status. */
        isActive: boolean('is_active').notNull().default(true),
        /** Total campaigns verified. */
        totalVerified: integer('total_verified').notNull().default(0),
        /** Total times slashed. */
        totalSlashed: integer('total_slashed').notNull().default(0),
        registeredAt: timestamp('registered_at').defaultNow().notNull(),
        updatedAt: timestamp('updated_at').defaultNow().notNull(),
    },
    (table) => [
        index('idx_verifiers_address').on(table.address),
        index('idx_verifiers_active').on(table.isActive),
        index('idx_verifiers_reputation').on(table.reputation),
    ],
);

// ==================== Notifications ====================

/**
 * Notifications table — user notification records.
 * Per 项目文档 §10.2: notifications — 通知记录
 */
export const notifications = pgTable(
    'notifications',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        /** Recipient address. */
        recipientAddress: varchar('recipient_address', { length: 42 }).notNull(),
        type: notificationTypeEnum('type').notNull(),
        title: varchar('title', { length: 200 }).notNull(),
        message: text('message'),
        /** Related entity (campaign ID, proposal ID, etc). */
        referenceId: varchar('reference_id', { length: 100 }),
        /** Whether the user has read this notification. */
        isRead: boolean('is_read').notNull().default(false),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (table) => [
        index('idx_notifications_recipient').on(table.recipientAddress),
        index('idx_notifications_unread').on(table.recipientAddress, table.isRead),
    ],
);

