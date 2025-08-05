"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import { Loader2, ExternalLink } from "lucide-react";
import { useHopeBalance, useVotingPower } from "@/lib/contracts/hooks";
import { fetchCampaigns, type CampaignSummary, type Donation } from "@/lib/api";

/**
 * Dashboard Page — User's personal hub showing their donations, campaigns, and NFTs.
 * Loads data from the API and on-chain reads based on connected wallet.
 */

// ==================== Types ====================

type Tab = "donations" | "campaigns" | "nfts";

// ==================== Component ====================

export default function DashboardPage() {
    const [activeTab, setActiveTab] = useState<Tab>("donations");
    const { address, isConnected } = useAccount();

    // On-chain data
    const hopeBalance = useHopeBalance();
    const votingPower = useVotingPower();

    // API data
    const [userCampaigns, setUserCampaigns] = useState<CampaignSummary[]>([]);
    const [recentDonations, _setRecentDonations] = useState<Donation[]>([]);
    const [loading, setLoading] = useState(false);

    /** Load user-specific data from the API. */
    const loadUserData = useCallback(async () => {
        if (!address) return;
        setLoading(true);

        try {
            // Load campaigns created by the user
            const campaignData = await fetchCampaigns({ search: address, limit: 10 });
            setUserCampaigns(campaignData.campaigns);
        } catch {
            // Silently fail — data will appear empty
        } finally {
            setLoading(false);
        }
    }, [address]);

    useEffect(() => {
        if (isConnected && address) {
            loadUserData();
        }
    }, [isConnected, address, loadUserData]);

    // ==================== Helpers ====================

    const formatBalance = (value: unknown) => {
        if (!value) return "0";
        return Number(formatEther(value as bigint)).toLocaleString(undefined, {
            maximumFractionDigits: 2,
        });
    };

    const shortenAddress = (addr: string) =>
        `${addr.slice(0, 6)}...${addr.slice(-4)}`;

    const formatAmount = (wei: string) => {
        const eth = Number(formatEther(BigInt(wei)));
        return eth.toLocaleString(undefined, { maximumFractionDigits: 2 });
    };

    // ==================== Not Connected State ====================

    if (!isConnected) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center"
                >
                    <div className="text-6xl mb-6">🔗</div>
                    <h1 className="text-3xl font-bold mb-4">Connect Your Wallet</h1>
                    <p className="text-foreground/60 max-w-md mx-auto mb-8">
                        Connect your wallet to view your dashboard, track donations, manage
                        campaigns, and see your donation badges.
                    </p>
                </motion.div>
            </div>
        );
    }

    // ==================== Stats ====================

    const stats = [
        {
            label: "HOPE Balance",
            value: formatBalance(hopeBalance.data),
            icon: "💎",
        },
        {
            label: "Voting Power",
            value: formatBalance(votingPower.data),
            icon: "🗳️",
        },
        {
            label: "My Campaigns",
            value: userCampaigns.length.toString(),
            icon: "📋",
        },
    ];

    const tabs: { key: Tab; label: string; icon: string; count: number }[] = [
        { key: "donations", label: "My Donations", icon: "💰", count: recentDonations.length },
        { key: "campaigns", label: "My Campaigns", icon: "📋", count: userCampaigns.length },
        { key: "nfts", label: "Donation Badges", icon: "🏆", count: 0 },
    ];

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
                    <h1 className="text-4xl font-bold mb-2">
                        My <span className="text-gradient">Dashboard</span>
                    </h1>
                    <p className="text-foreground/60">
                        {address && (
                            <span className="font-mono text-sm bg-muted/50 px-3 py-1 rounded-lg">
                                {shortenAddress(address)}
                            </span>
                        )}
                    </p>
                </motion.div>

                {/* Stats Overview */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
                    {stats.map((stat) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="card-glass p-5 rounded-2xl text-center"
                        >
                            <div className="text-2xl mb-2">{stat.icon}</div>
                            <div className="text-2xl font-bold">{stat.value}</div>
                            <div className="text-sm text-foreground/50">{stat.label}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Tab Selector */}
                <div className="flex gap-2 mb-8 bg-muted/50 p-1 rounded-xl w-fit">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                                activeTab === tab.key
                                    ? "bg-primary text-white shadow-md"
                                    : "text-foreground/60 hover:text-foreground"
                            }`}
                        >
                            <span>{tab.icon}</span>
                            {tab.label}
                            <span
                                className={`px-2 py-0.5 rounded-full text-xs ${
                                    activeTab === tab.key ? "bg-white/20" : "bg-foreground/10"
                                }`}
                            >
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Loading */}
                {loading && (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <span className="ml-3 text-foreground/60">Loading...</span>
                    </div>
                )}

                {/* Tab Content */}
                {!loading && (
                    <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                        {activeTab === "donations" && (
                            <div className="space-y-3">
                                {recentDonations.length === 0 ? (
                                    <div className="text-center py-12 card-glass rounded-2xl">
                                        <div className="text-4xl mb-3">💝</div>
                                        <h3 className="text-lg font-semibold mb-2">No donations yet</h3>
                                        <p className="text-foreground/50 mb-4">
                                            Support a campaign and your donations will appear here.
                                        </p>
                                        <Link
                                            href="/explore"
                                            className="inline-block btn-primary px-6 py-2 rounded-xl"
                                        >
                                            Explore Campaigns
                                        </Link>
                                    </div>
                                ) : (
                                    recentDonations.map((d) => (
                                        <div
                                            key={d.id}
                                            className="card-glass p-5 rounded-xl flex items-center justify-between"
                                        >
                                            <div>
                                                <h3 className="font-medium">Donation</h3>
                                                <p className="text-sm text-foreground/50">
                                                    {new Date(d.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-primary">
                                                    {formatAmount(d.amount)} ETH
                                                </p>
                                                <a
                                                    href={`https://basescan.org/tx/${d.transactionHash}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-foreground/40 hover:text-primary transition-colors flex items-center gap-1 justify-end"
                                                >
                                                    {d.transactionHash.slice(0, 10)}...
                                                    <ExternalLink className="w-3 h-3" />
                                                </a>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {activeTab === "campaigns" && (
                            <div className="space-y-3">
                                {userCampaigns.length === 0 ? (
                                    <div className="text-center py-12 card-glass rounded-2xl">
                                        <div className="text-4xl mb-3">🚀</div>
                                        <h3 className="text-lg font-semibold mb-2">No campaigns yet</h3>
                                        <p className="text-foreground/50 mb-4">
                                            Launch your first campaign and track it here.
                                        </p>
                                        <Link
                                            href="/campaign/create"
                                            className="inline-block btn-primary px-6 py-2 rounded-xl"
                                        >
                                            Create Campaign
                                        </Link>
                                    </div>
                                ) : (
                                    userCampaigns.map((c) => {
                                        const progress = c.progressBps / 100;
                                        return (
                                            <Link key={c.id} href={`/campaign/${c.id}`}>
                                                <div className="card-glass p-5 rounded-xl hover:border-primary/30 transition-all">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h3 className="font-medium">{c.title}</h3>
                                                        <span
                                                            className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                                                                c.status === "active"
                                                                    ? "bg-emerald-500/20 text-emerald-400"
                                                                    : "bg-blue-500/20 text-blue-400"
                                                            }`}
                                                        >
                                                            {c.status}
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-muted rounded-full h-2 mb-2">
                                                        <div
                                                            className="bg-primary h-2 rounded-full transition-all"
                                                            style={{ width: `${Math.min(progress, 100)}%` }}
                                                        />
                                                    </div>
                                                    <div className="flex justify-between text-sm text-foreground/50">
                                                        <span>
                                                            {formatAmount(c.totalRaised)} /{" "}
                                                            {formatAmount(c.goalAmount)}
                                                        </span>
                                                        <span>{c.donorCount} donors</span>
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                    })
                                )}
                            </div>
                        )}

                        {activeTab === "nfts" && (
                            <div className="text-center py-12 card-glass rounded-2xl">
                                <div className="text-4xl mb-3">🏆</div>
                                <h3 className="text-lg font-semibold mb-2">Donation Badges</h3>
                                <p className="text-foreground/50 max-w-md mx-auto">
                                    Earn soulbound NFT badges by donating to campaigns. Your badges reflect
                                    your tier level based on cumulative donations.
                                </p>
                                <div className="grid grid-cols-5 gap-3 max-w-lg mx-auto mt-6">
                                    {[
                                        { tier: 1, name: "Supporter", emoji: "💚", threshold: "100" },
                                        { tier: 2, name: "Patron", emoji: "🌟", threshold: "500" },
                                        { tier: 3, name: "Champion", emoji: "🔥", threshold: "1,000" },
                                        { tier: 4, name: "Hero", emoji: "👑", threshold: "5,000" },
                                        { tier: 5, name: "Legend", emoji: "💎", threshold: "10,000" },
                                    ].map((badge) => (
                                        <div
                                            key={badge.tier}
                                            className="p-3 rounded-xl bg-background/30 border border-border text-center"
                                        >
                                            <div className="text-2xl mb-1">{badge.emoji}</div>
                                            <div className="text-xs font-medium">{badge.name}</div>
                                            <div className="text-[10px] text-foreground/40">
                                                {badge.threshold}+
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
}
