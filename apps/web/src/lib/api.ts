/**
 * @module api
 * @description Typed API client for the HopeDAO backend.
 *
 * Centralizes all API calls so frontend components have a clean, consistent
 * interface. Handles error responses, pagination, and request typing.
 */

/** Base URL of the HopeDAO API. */
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// ==================== Types ====================

export interface PaginationParams {
    page?: number;
    limit?: number;
}

export interface PaginationInfo {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface CampaignSummary {
    id: string;
    onChainId: number;
    contractAddress: string;
    creator: string;
    title: string;
    description: string;
    category: string;
    metadataUri: string;
    goalAmount: string;
    totalRaised: string;
    donorCount: number;
    status: string;
    deadline: string;
    createdAt: string;
    progressBps: number;
}

export interface CampaignDetail extends CampaignSummary {
    updatedAt: string;
    blockNumber: string | null;
    transactionHash: string | null;
    paymentToken: string;
}

export interface Milestone {
    id: string;
    milestoneIndex: number;
    description: string;
    targetAmount: string;
    releasedAmount: string;
    status: string;
    deadline: string | null;
    evidenceHash: string | null;
}

export interface Donation {
    id: string;
    donor: string;
    amount: string;
    token: string | null;
    transactionHash: string;
    createdAt: string;
}

export interface Proposal {
    id: string;
    proposalId: string;
    proposer: string;
    title: string;
    description: string;
    votesFor: string;
    votesAgainst: string;
    votesAbstain: string;
    status: string;
    startBlock: string | null;
    endBlock: string | null;
    createdAt: string;
    executedAt: string | null;
}

export interface GovernanceStats {
    totalProposals: number;
    activeProposals: number;
    executedProposals: number;
    quorumPercentage: number;
}

export interface AnalyticsOverview {
    totalRaisedWei: string;
    activeCampaigns: number;
    completedCampaigns: number;
    totalDonors: number;
    totalDonations: number;
    averageDonation: string;
}

export interface CategoryBreakdown {
    name: string;
    campaigns: number;
    raisedWei: string;
    percentage: number;
}

export interface VerifierInfo {
    address: string;
    stakeAmount: string;
    stakeFormatted: string;
    reputation: number;
    isActive: boolean;
    totalVerified: number;
    totalSlashed?: number;
    registeredAt?: string;
}

export interface TokenInfo {
    name: string;
    symbol: string;
    decimals: number;
    totalSupply: string;
    totalSupplyFormatted: string;
    maxSupply: string;
    maxSupplyFormatted: string;
    contractAddress: string;
}

export interface TreasuryInfo {
    balanceWei: string;
    balanceFormatted: string;
    dailyLimitWei: string;
    dailyLimitFormatted: string;
    totalMatchingDistributed: string;
    paused: boolean;
}

// ==================== Fetch Utility ====================

class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const url = `${API_BASE}${path}`;
    const res = await fetch(url, {
        ...init,
        headers: {
            'Content-Type': 'application/json',
            ...init?.headers,
        },
    });

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.error || `API error: ${res.status}`);
    }

    return res.json();
}

// ==================== Campaigns ====================

export interface CampaignListParams extends PaginationParams {
    status?: string;
    category?: string;
    sort?: string;
    search?: string;
}

export async function fetchCampaigns(params: CampaignListParams = {}) {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.set('page', String(params.page));
    if (params.limit) searchParams.set('limit', String(params.limit));
    if (params.status) searchParams.set('status', params.status);
    if (params.category) searchParams.set('category', params.category);
    if (params.sort) searchParams.set('sort', params.sort);
    if (params.search) searchParams.set('search', params.search);

    const qs = searchParams.toString();
    return apiFetch<{
        campaigns: CampaignSummary[];
        pagination: PaginationInfo;
    }>(`/api/campaigns${qs ? `?${qs}` : ''}`);
}

export async function fetchCampaignDetail(id: string) {
    return apiFetch<{
        campaign: CampaignDetail;
        milestones: Milestone[];
    }>(`/api/campaigns/${id}`);
}

export async function fetchCampaignDonations(id: string, params: PaginationParams = {}) {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.set('page', String(params.page));
    if (params.limit) searchParams.set('limit', String(params.limit));

    const qs = searchParams.toString();
    return apiFetch<{
        donations: Donation[];
        pagination: PaginationInfo;
    }>(`/api/campaigns/${id}/donations${qs ? `?${qs}` : ''}`);
}

// ==================== Governance ====================

export async function fetchProposals(params: PaginationParams & { status?: string } = {}) {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.set('page', String(params.page));
    if (params.limit) searchParams.set('limit', String(params.limit));
    if (params.status) searchParams.set('status', params.status);

    const qs = searchParams.toString();
    return apiFetch<{
        proposals: Proposal[];
        pagination: PaginationInfo;
    }>(`/api/governance/proposals${qs ? `?${qs}` : ''}`);
}

export async function fetchGovernanceStats() {
    return apiFetch<GovernanceStats>('/api/governance/stats');
}

// ==================== Analytics ====================

export async function fetchAnalyticsOverview() {
    return apiFetch<AnalyticsOverview>('/api/analytics/overview');
}

export async function fetchCategoryBreakdown() {
    return apiFetch<{ categories: CategoryBreakdown[] }>('/api/analytics/categories');
}

export async function fetchTopCampaigns() {
    return apiFetch<{ campaigns: CampaignSummary[] }>('/api/analytics/top-campaigns');
}

export async function fetchTreasuryInfo() {
    return apiFetch<TreasuryInfo>('/api/analytics/treasury');
}

// ==================== Token ====================

export async function fetchTokenInfo() {
    return apiFetch<TokenInfo>('/api/token/info');
}

export async function fetchTokenBalance(address: string) {
    return apiFetch<{
        address: string;
        balance: string;
        balanceFormatted: string;
        votingPower: string;
        votingPowerFormatted: string;
        delegatedTo: string | null;
    }>(`/api/token/balance/${address}`);
}

// ==================== Verifiers ====================

export async function fetchVerifiers() {
    return apiFetch<{
        verifiers: VerifierInfo[];
        totalCount: number;
        activeCount: number;
        totalStaked: string;
        totalStakedFormatted: string;
    }>('/api/verifiers');
}

export async function fetchVerifierLeaderboard() {
    return apiFetch<{
        leaderboard: (VerifierInfo & { rank: number })[];
        totalVerifiers: number;
    }>('/api/verifiers/leaderboard');
}

export async function fetchVerifierDetail(address: string) {
    return apiFetch<VerifierInfo>(`/api/verifiers/${address}`);
}
