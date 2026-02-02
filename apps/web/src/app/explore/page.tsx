'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, Heart, Clock, Users, Loader2 } from 'lucide-react';
import { cn, formatPercent } from '@/lib/utils';
import { fetchCampaigns, type CampaignSummary, type CampaignListParams } from '@/lib/api';
import { formatEther } from 'viem';

/** Campaign category filter options. */
const CATEGORIES = [
    'All',
    'Medical',
    'Education',
    'Disaster Relief',
    'Community',
    'Emergency',
    'Children',
    'Elderly',
] as const;

/** Sort options. */
const SORT_OPTIONS = [
    { value: 'trending', label: 'Trending' },
    { value: 'newest', label: 'Newest' },
    { value: 'most-funded', label: 'Most Funded' },
    { value: 'ending-soon', label: 'Ending Soon' },
] as const;

/** Status badge color mapping. */
const STATUS_COLORS: Record<string, string> = {
    active: 'bg-emerald-500/20 text-emerald-400',
    completed: 'bg-blue-500/20 text-blue-400',
    cancelled: 'bg-red-500/20 text-red-400',
    expired: 'bg-amber-500/20 text-amber-400',
};

export default function ExplorePage() {
    const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Filter state
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [sortBy, setSortBy] = useState<string>('trending');
    const [searchQuery, setSearchQuery] = useState('');

    /** Fetch campaigns from the API with current filters. */
    const loadCampaigns = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const params: CampaignListParams = {
                page,
                limit: 12,
                sort: sortBy,
            };

            if (selectedCategory !== 'All') {
                params.category = selectedCategory;
            }

            if (searchQuery.trim()) {
                params.search = searchQuery.trim();
            }

            const data = await fetchCampaigns(params);
            setCampaigns(data.campaigns);
            setTotalPages(data.pagination.totalPages);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load campaigns');
        } finally {
            setLoading(false);
        }
    }, [page, selectedCategory, sortBy, searchQuery]);

    // Reload when filters change
    useEffect(() => {
        loadCampaigns();
    }, [loadCampaigns]);

    // Reset page when filters change
    useEffect(() => {
        setPage(1);
    }, [selectedCategory, sortBy, searchQuery]);

    /** Format wei amount to human-readable string. */
    const formatAmount = (wei: string) => {
        const eth = Number(formatEther(BigInt(wei)));
        return eth.toLocaleString(undefined, { maximumFractionDigits: 2 });
    };

    /** Calculate days remaining from ISO deadline string. */
    const daysLeft = (deadline: string) => {
        const diff = new Date(deadline).getTime() - Date.now();
        if (diff <= 0) return 0;
        return Math.ceil(diff / (1000 * 60 * 60 * 24));
    };

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        Explore <span className="text-gradient">Campaigns</span>
                    </h1>
                    <p className="text-foreground/60 text-lg max-w-2xl mx-auto">
                        Discover verified campaigns making a real difference. Every donation is
                        transparent and milestone-tracked on-chain.
                    </p>
                </motion.div>

                {/* Search & Filters */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex flex-col md:flex-row gap-4 mb-8"
                >
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                        <input
                            type="text"
                            placeholder="Search campaigns..."
                            aria-label="Search campaigns"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        />
                    </div>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary outline-none transition-all min-w-[160px]"
                    >
                        {SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </motion.div>

                {/* Category Chips */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="flex flex-wrap gap-2 mb-10"
                >
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={cn(
                                'px-4 py-2 rounded-full text-sm font-medium transition-all',
                                selectedCategory === cat
                                    ? 'bg-primary text-white shadow-md'
                                    : 'bg-muted text-foreground/60 hover:bg-muted/80',
                            )}
                        >
                            {cat}
                        </button>
                    ))}
                </motion.div>

                {/* Loading State */}
                {loading && (
                    <div className="flex items-center justify-center py-20" role="status" aria-live="polite">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <span className="ml-3 text-foreground/60">Loading campaigns...</span>
                    </div>
                )}

                {/* Error State */}
                {error && !loading && (
                    <div className="text-center py-20" role="alert">
                        <p className="text-red-400 mb-4">{error}</p>
                        <button
                            onClick={loadCampaigns}
                            className="btn-primary px-6 py-2 rounded-xl"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && campaigns.length === 0 && (
                    <div className="text-center py-20">
                        <div className="text-5xl mb-4">🔍</div>
                        <h3 className="text-xl font-semibold mb-2">No campaigns found</h3>
                        <p className="text-foreground/60">
                            {searchQuery
                                ? 'Try a different search term or filter.'
                                : 'Be the first to create a campaign!'}
                        </p>
                        {!searchQuery && (
                            <Link
                                href="/campaign/create"
                                className="inline-block mt-4 btn-primary px-6 py-3 rounded-xl"
                            >
                                Create Campaign
                            </Link>
                        )}
                    </div>
                )}

                {/* Campaign Grid */}
                {!loading && !error && campaigns.length > 0 && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {campaigns.map((campaign, i) => {
                                const progress = campaign.progressBps / 100;
                                const remaining = daysLeft(campaign.deadline);

                                return (
                                    <motion.div
                                        key={campaign.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                    >
                                        <Link href={`/campaign/${campaign.id}`}>
                                            <div className="card-glass rounded-2xl overflow-hidden hover:border-primary/50 transition-all group cursor-pointer">
                                                {/* Gradient placeholder for campaign image */}
                                                <div className="h-48 bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
                                                    <Heart className="w-12 h-12 text-white/40 group-hover:scale-110 transition-transform" />
                                                </div>

                                                <div className="p-5">
                                                    {/* Category & Status */}
                                                    <div className="flex items-center justify-between mb-3">
                                                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                                                            {campaign.category || 'General'}
                                                        </span>
                                                        <span
                                                            className={cn(
                                                                'px-3 py-1 rounded-full text-xs font-medium capitalize',
                                                                STATUS_COLORS[campaign.status] || STATUS_COLORS.active,
                                                            )}
                                                        >
                                                            {campaign.status}
                                                        </span>
                                                    </div>

                                                    {/* Title & Description */}
                                                    <h3 className="font-semibold text-lg mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                                                        {campaign.title}
                                                    </h3>
                                                    <p className="text-foreground/50 text-sm line-clamp-2 mb-4">
                                                        {campaign.description || 'Supporting a great cause.'}
                                                    </p>

                                                    {/* Progress Bar */}
                                                    <div className="w-full bg-muted rounded-full h-2 mb-3">
                                                        <div
                                                            className="bg-primary h-2 rounded-full transition-all"
                                                            style={{ width: `${Math.min(progress, 100)}%` }}
                                                        />
                                                    </div>

                                                    {/* Stats */}
                                                    <div className="flex items-center justify-between text-sm">
                                                        <div>
                                                            <span className="font-semibold text-primary">
                                                                {formatAmount(campaign.totalRaised)}
                                                            </span>
                                                            <span className="text-foreground/40">
                                                                {' '}/ {formatAmount(campaign.goalAmount)}
                                                            </span>
                                                        </div>
                                                        <span className="text-foreground/50">
                                                            {formatPercent(progress)}
                                                        </span>
                                                    </div>

                                                    {/* Footer Stats */}
                                                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border text-xs text-foreground/50">
                                                        <div className="flex items-center gap-1">
                                                            <Users className="w-3.5 h-3.5" />
                                                            {campaign.donorCount} donors
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <Clock className="w-3.5 h-3.5" />
                                                            {remaining > 0
                                                                ? `${remaining} days left`
                                                                : 'Ended'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    </motion.div>
                                );
                            })}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-center gap-2 mt-10">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    className="px-4 py-2 rounded-lg bg-muted text-foreground/60 disabled:opacity-30 hover:bg-muted/80 transition-all"
                                >
                                    ← Previous
                                </button>
                                <span className="px-4 py-2 text-sm text-foreground/60">
                                    Page {page} of {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page >= totalPages}
                                    className="px-4 py-2 rounded-lg bg-muted text-foreground/60 disabled:opacity-30 hover:bg-muted/80 transition-all"
                                >
                                    Next →
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
