'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Vote, Clock, CheckCircle, XCircle, Users, Shield, FileText, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchProposals, fetchGovernanceStats, type Proposal, type GovernanceStats } from '@/lib/api';
import { useVotingPower, useCastVote } from '@/lib/contracts/hooks';
import { useAccount } from 'wagmi';

/** Status icons and color mappings. */
const STATUS_CONFIG: Record<string, { icon: typeof Vote; color: string; bg: string }> = {
    active: { icon: Vote, color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
    pending: { icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/20' },
    succeeded: { icon: CheckCircle, color: 'text-blue-400', bg: 'bg-blue-500/20' },
    executed: { icon: CheckCircle, color: 'text-violet-400', bg: 'bg-violet-500/20' },
    defeated: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20' },
    cancelled: { icon: XCircle, color: 'text-gray-400', bg: 'bg-gray-500/20' },
    queued: { icon: Clock, color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
};

/** Format large vote counts to human-readable shorthand. */
function formatVotes(raw: string): string {
    const n = Number(raw) / 1e18; // Convert from wei to token units
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return n.toFixed(0);
}

export default function GovernancePage() {
    const { isConnected } = useAccount();
    const votingPower = useVotingPower();
    const { castVote, isPending: isVoting } = useCastVote();

    const [proposals, setProposals] = useState<Proposal[]>([]);
    const [stats, setStats] = useState<GovernanceStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState('all');

    /** Load governance data from the API. */
    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const [proposalData, statsData] = await Promise.all([
                fetchProposals({ status: statusFilter !== 'all' ? statusFilter : undefined, limit: 20 }),
                fetchGovernanceStats(),
            ]);
            setProposals(proposalData.proposals);
            setStats(statsData);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load governance data');
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    /** Governance statistics display. */
    const govStats = [
        { label: 'Total Proposals', value: stats?.totalProposals ?? 0, icon: FileText, color: 'text-violet-400' },
        { label: 'Active Proposals', value: stats?.activeProposals ?? 0, icon: Vote, color: 'text-emerald-400' },
        { label: 'Executed', value: stats?.executedProposals ?? 0, icon: CheckCircle, color: 'text-blue-400' },
        { label: 'Quorum', value: `${stats?.quorumPercentage ?? 4}%`, icon: Users, color: 'text-amber-400' },
    ];

    /** Handle vote casting. */
    const handleVote = (proposalId: string, support: 0 | 1 | 2) => {
        if (!isConnected) return;
        castVote(BigInt(proposalId), support);
    };

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="text-gradient">Governance</span>
                    </h1>
                    <p className="text-foreground/60 text-lg max-w-2xl mx-auto">
                        Shape the future of HopeDAO. Vote on proposals, delegate your tokens,
                        and participate in transparent on-chain governance.
                    </p>
                </motion.div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                    {govStats.map((stat, i) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="card-glass p-5 rounded-2xl text-center"
                        >
                            <stat.icon className={cn('w-6 h-6 mx-auto mb-2', stat.color)} />
                            <div className="text-2xl font-bold">{stat.value}</div>
                            <div className="text-xs text-foreground/50">{stat.label}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Voting Power Banner */}
                {isConnected && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="card-glass p-4 rounded-xl mb-8 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3">
                            <Shield className="w-5 h-5 text-primary" />
                            <span className="text-sm">
                                Your Voting Power:{' '}
                                <span className="font-bold text-primary">
                                    {votingPower.data
                                        ? formatVotes(votingPower.data.toString())
                                        : '0'}{' '}
                                    HOPE
                                </span>
                            </span>
                        </div>
                    </motion.div>
                )}

                {/* Status Filter */}
                <div className="flex flex-wrap gap-2 mb-8">
                    {['all', 'active', 'pending', 'succeeded', 'executed', 'defeated'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={cn(
                                'px-4 py-2 rounded-full text-sm font-medium transition-all capitalize',
                                statusFilter === status
                                    ? 'bg-primary text-white shadow-md'
                                    : 'bg-muted text-foreground/60 hover:bg-muted/80',
                            )}
                        >
                            {status}
                        </button>
                    ))}
                </div>

                {/* Loading */}
                {loading && (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <span className="ml-3 text-foreground/60">Loading proposals...</span>
                    </div>
                )}

                {/* Error */}
                {error && !loading && (
                    <div className="text-center py-20">
                        <p className="text-red-400 mb-4">{error}</p>
                        <button onClick={loadData} className="btn-primary px-6 py-2 rounded-xl">
                            Retry
                        </button>
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && proposals.length === 0 && (
                    <div className="text-center py-20">
                        <div className="text-5xl mb-4">📋</div>
                        <h3 className="text-xl font-semibold mb-2">No proposals found</h3>
                        <p className="text-foreground/60">
                            {statusFilter !== 'all'
                                ? 'No proposals with this status. Try "all".'
                                : 'No governance proposals yet. Be the first to propose!'}
                        </p>
                    </div>
                )}

                {/* Proposals List */}
                {!loading && !error && proposals.length > 0 && (
                    <div className="space-y-4">
                        {proposals.map((proposal, i) => {
                            const config = STATUS_CONFIG[proposal.status] || STATUS_CONFIG.pending;
                            const StatusIcon = config.icon;
                            const votesFor = BigInt(proposal.votesFor);
                            const votesAgainst = BigInt(proposal.votesAgainst);
                            const totalVotes = votesFor + votesAgainst;
                            const forPercent = totalVotes > 0n ? Number((votesFor * 100n) / totalVotes) : 0;
                            const againstPercent = totalVotes > 0n ? Number((votesAgainst * 100n) / totalVotes) : 0;

                            return (
                                <motion.div
                                    key={proposal.id}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    className="card-glass p-6 rounded-2xl"
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium capitalize',
                                                        config.bg,
                                                        config.color,
                                                    )}
                                                >
                                                    <StatusIcon className="w-3.5 h-3.5" />
                                                    {proposal.status}
                                                </span>
                                                <span className="text-xs text-foreground/40">
                                                    by {proposal.proposer.slice(0, 6)}...{proposal.proposer.slice(-4)}
                                                </span>
                                            </div>
                                            <h3 className="text-lg font-semibold mb-1">{proposal.title}</h3>
                                            <p className="text-sm text-foreground/50 line-clamp-2">
                                                {proposal.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Vote Breakdown */}
                                    <div className="space-y-2 mb-4">
                                        <div className="flex items-center gap-2">
                                            <span className="w-12 text-xs text-emerald-400">For</span>
                                            <div className="flex-1 bg-muted rounded-full h-2">
                                                <div
                                                    className="bg-emerald-500 h-2 rounded-full transition-all"
                                                    style={{ width: `${forPercent}%` }}
                                                />
                                            </div>
                                            <span className="w-20 text-right text-xs text-foreground/60">
                                                {formatVotes(proposal.votesFor)} ({forPercent}%)
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="w-12 text-xs text-red-400">Against</span>
                                            <div className="flex-1 bg-muted rounded-full h-2">
                                                <div
                                                    className="bg-red-500 h-2 rounded-full transition-all"
                                                    style={{ width: `${againstPercent}%` }}
                                                />
                                            </div>
                                            <span className="w-20 text-right text-xs text-foreground/60">
                                                {formatVotes(proposal.votesAgainst)} ({againstPercent}%)
                                            </span>
                                        </div>
                                    </div>

                                    {/* Vote Buttons */}
                                    {proposal.status === 'active' && isConnected && (
                                        <div className="flex gap-2 pt-3 border-t border-border">
                                            <button
                                                onClick={() => handleVote(proposal.proposalId, 1)}
                                                disabled={isVoting}
                                                className="flex-1 px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-all text-sm font-medium disabled:opacity-50"
                                            >
                                                Vote For
                                            </button>
                                            <button
                                                onClick={() => handleVote(proposal.proposalId, 0)}
                                                disabled={isVoting}
                                                className="flex-1 px-4 py-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all text-sm font-medium disabled:opacity-50"
                                            >
                                                Vote Against
                                            </button>
                                            <button
                                                onClick={() => handleVote(proposal.proposalId, 2)}
                                                disabled={isVoting}
                                                className="flex-1 px-4 py-2 rounded-xl bg-gray-500/10 text-gray-400 hover:bg-gray-500/20 transition-all text-sm font-medium disabled:opacity-50"
                                            >
                                                Abstain
                                            </button>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
