"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
    ArrowLeft, ExternalLink, Users, Target, Shield, Loader2, Heart,
    CheckCircle2, AlertCircle
} from "lucide-react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, type Address } from "viem";
import { cn } from "@/lib/utils";
import {
    fetchCampaignDetail, fetchCampaignDonations,
    type CampaignDetail, type Milestone, type Donation,
} from "@/lib/api";
import { CAMPAIGN_ABI } from "@/lib/contracts/abis";

/**
 * Campaign Detail Page — Shows full campaign info, milestones, donations,
 * and a live donation form with on-chain interaction.
 */

/** Status badge styling. */
const STATUS_STYLES: Record<string, string> = {
    active: "bg-emerald-500/20 text-emerald-400",
    completed: "bg-blue-500/20 text-blue-400",
    cancelled: "bg-red-500/20 text-red-400",
    expired: "bg-amber-500/20 text-amber-400",
};

/** Milestone status styling. */
const MILESTONE_STYLES: Record<string, string> = {
    pending: "border-foreground/20 text-foreground/60",
    approved: "border-emerald-500 text-emerald-400",
    rejected: "border-red-500 text-red-400",
};

export default function CampaignDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string;

    const { isConnected } = useAccount();

    // Data state
    const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
    const [milestones, setMilestones] = useState<Milestone[]>([]);
    const [donations, setDonations] = useState<Donation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Donation form
    const [donationAmount, setDonationAmount] = useState("");
    const [showDonateForm, setShowDonateForm] = useState(false);

    // Contract interaction
    const { writeContract, data: txHash, isPending: isWriting, error: writeError } = useWriteContract();
    const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash: txHash });

    // ==================== Data Loading ====================

    useEffect(() => {
        if (!id) return;

        async function loadData() {
            setLoading(true);
            setError(null);

            try {
                const [detailData, donationData] = await Promise.all([
                    fetchCampaignDetail(id),
                    fetchCampaignDonations(id, { limit: 10 }),
                ]);
                setCampaign(detailData.campaign);
                setMilestones(detailData.milestones);
                setDonations(donationData.donations);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load campaign");
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [id]);

    // ==================== Handlers ====================

    const handleDonate = () => {
        if (!campaign || !isConnected || !donationAmount) return;

        writeContract({
            address: campaign.contractAddress as Address,
            abi: CAMPAIGN_ABI,
            functionName: "donate",
            value: parseEther(donationAmount),
        });
    };

    // ==================== Helpers ====================

    const formatAmount = (wei: string) => {
        const eth = Number(formatEther(BigInt(wei)));
        return eth.toLocaleString(undefined, { maximumFractionDigits: 4 });
    };

    const daysLeft = (deadline: string) => {
        const diff = new Date(deadline).getTime() - Date.now();
        if (diff <= 0) return 0;
        return Math.ceil(diff / (1000 * 60 * 60 * 24));
    };

    const shortenAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

    // ==================== Loading State ====================

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-foreground/60">Loading campaign...</span>
            </div>
        );
    }

    if (error || !campaign) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center">
                    <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold mb-2">Campaign Not Found</h2>
                    <p className="text-foreground/60 mb-6">{error || "This campaign doesn't exist."}</p>
                    <Link href="/explore" className="btn-primary px-6 py-3 rounded-xl">
                        Browse Campaigns
                    </Link>
                </div>
            </div>
        );
    }

    // ==================== Render ====================

    const progress = campaign.progressBps / 100;
    const remaining = daysLeft(campaign.deadline);

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-5xl mx-auto">
                {/* Back Button */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <button
                        onClick={() => router.back()}
                        className="flex items-center gap-2 text-foreground/60 hover:text-foreground transition-colors mb-8"
                    >
                        <ArrowLeft className="w-4 h-4" /> Back to Explore
                    </button>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Campaign Header */}
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                            <div className="h-56 bg-gradient-to-br from-primary/30 to-accent/30 rounded-2xl flex items-center justify-center mb-6">
                                <Heart className="w-16 h-16 text-white/30" />
                            </div>

                            <div className="flex items-center gap-3 mb-3">
                                <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                                    {campaign.category || "General"}
                                </span>
                                <span className={cn("px-3 py-1 rounded-full text-xs font-medium capitalize", STATUS_STYLES[campaign.status] || STATUS_STYLES.active)}>
                                    {campaign.status}
                                </span>
                            </div>

                            <h1 className="text-3xl font-bold mb-3">{campaign.title}</h1>
                            <p className="text-foreground/60 leading-relaxed">
                                {campaign.description || "No description provided."}
                            </p>

                            {/* Creator Info */}
                            <div className="flex items-center gap-2 mt-4 text-sm text-foreground/50">
                                <span>Created by</span>
                                <a
                                    href={`https://basescan.org/address/${campaign.creator}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono text-primary hover:underline flex items-center gap-1"
                                >
                                    {shortenAddress(campaign.creator)}
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>
                        </motion.div>

                        {/* Milestones */}
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                                <Target className="w-5 h-5 text-primary" /> Milestones
                            </h2>
                            {milestones.length === 0 ? (
                                <p className="text-foreground/50 text-sm">No milestones defined.</p>
                            ) : (
                                <div className="space-y-3">
                                    {milestones.map((m, i) => (
                                        <div
                                            key={m.id}
                                            className={cn("p-4 rounded-xl border-l-4 bg-background/30", MILESTONE_STYLES[m.status] || MILESTONE_STYLES.pending)}
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="font-medium text-sm">
                                                    #{i + 1}: {m.description}
                                                </span>
                                                <span className="text-xs capitalize px-2 py-0.5 rounded-full bg-foreground/5">
                                                    {m.status}
                                                </span>
                                            </div>
                                            <div className="flex gap-4 text-xs text-foreground/40">
                                                <span>Target: {formatAmount(m.targetAmount)} ETH</span>
                                                <span>Released: {formatAmount(m.releasedAmount)} ETH</span>
                                                {m.deadline && <span>Due: {new Date(m.deadline).toLocaleDateString()}</span>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>

                        {/* Recent Donations */}
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                                <Users className="w-5 h-5 text-primary" /> Recent Donations
                            </h2>
                            {donations.length === 0 ? (
                                <p className="text-foreground/50 text-sm">No donations yet. Be the first!</p>
                            ) : (
                                <div className="space-y-2">
                                    {donations.map((d) => (
                                        <div key={d.id} className="card-glass p-4 rounded-xl flex items-center justify-between">
                                            <div>
                                                <span className="font-mono text-sm">{shortenAddress(d.donor)}</span>
                                                <p className="text-xs text-foreground/40">
                                                    {new Date(d.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-bold text-primary">{formatAmount(d.amount)} ETH</span>
                                                <a
                                                    href={`https://basescan.org/tx/${d.transactionHash}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block text-xs text-foreground/40 hover:text-primary"
                                                >
                                                    {d.transactionHash.slice(0, 10)}... ↗
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    </div>

                    {/* Sidebar — Stats + Donate */}
                    <div className="space-y-6">
                        {/* Progress Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.05 }}
                            className="card-glass p-6 rounded-2xl sticky top-24"
                        >
                            <div className="text-center mb-6">
                                <p className="text-3xl font-bold text-primary">{formatAmount(campaign.totalRaised)}</p>
                                <p className="text-foreground/50 text-sm">of {formatAmount(campaign.goalAmount)} ETH raised</p>
                            </div>

                            {/* Progress Bar */}
                            <div className="w-full bg-muted rounded-full h-3 mb-4">
                                <div
                                    className="bg-gradient-to-r from-primary to-accent h-3 rounded-full transition-all"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-3 mb-6 text-center">
                                <div>
                                    <p className="text-lg font-bold">{Math.round(progress)}%</p>
                                    <p className="text-xs text-foreground/50">Funded</p>
                                </div>
                                <div>
                                    <p className="text-lg font-bold">{campaign.donorCount}</p>
                                    <p className="text-xs text-foreground/50">Donors</p>
                                </div>
                                <div>
                                    <p className="text-lg font-bold">{remaining}</p>
                                    <p className="text-xs text-foreground/50">Days Left</p>
                                </div>
                            </div>

                            {/* Donate Section */}
                            {campaign.status === "active" && (
                                <>
                                    {!showDonateForm ? (
                                        <button
                                            onClick={() => setShowDonateForm(true)}
                                            className="w-full btn-primary py-3 rounded-xl font-semibold flex items-center justify-center gap-2"
                                        >
                                            <Heart className="w-5 h-5" /> Donate Now
                                        </button>
                                    ) : (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            className="space-y-3"
                                        >
                                            <div className="grid grid-cols-4 gap-2">
                                                {["0.01", "0.05", "0.1", "0.5"].map((amount) => (
                                                    <button
                                                        key={amount}
                                                        onClick={() => setDonationAmount(amount)}
                                                        className={cn(
                                                            "py-2 rounded-lg text-sm font-medium transition-all",
                                                            donationAmount === amount
                                                                ? "bg-primary text-white"
                                                                : "bg-muted text-foreground/60 hover:bg-muted/80",
                                                        )}
                                                    >
                                                        {amount}
                                                    </button>
                                                ))}
                                            </div>

                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={donationAmount}
                                                    onChange={(e) => setDonationAmount(e.target.value)}
                                                    placeholder="Custom amount"
                                                    step="0.001"
                                                    className="w-full px-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary outline-none pr-14"
                                                />
                                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/40 text-sm">
                                                    ETH
                                                </span>
                                            </div>

                                            {/* Transaction State */}
                                            {isConfirmed && (
                                                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                                    <span className="text-sm text-emerald-400">Donation confirmed!</span>
                                                </div>
                                            )}

                                            {writeError && (
                                                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
                                                    <p className="text-xs text-red-400">{writeError.message.slice(0, 100)}</p>
                                                </div>
                                            )}

                                            {!isConnected ? (
                                                <p className="text-sm text-amber-400 text-center">
                                                    Connect your wallet to donate
                                                </p>
                                            ) : (
                                                <button
                                                    onClick={handleDonate}
                                                    disabled={!donationAmount || Number(donationAmount) <= 0 || isWriting || isConfirming}
                                                    className="w-full btn-primary py-3 rounded-xl font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                                                >
                                                    {isWriting || isConfirming ? (
                                                        <>
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                            {isWriting ? "Confirm in Wallet..." : "Confirming..."}
                                                        </>
                                                    ) : (
                                                        `Donate ${donationAmount || "0"} ETH`
                                                    )}
                                                </button>
                                            )}
                                        </motion.div>
                                    )}
                                </>
                            )}

                            {/* Contract Address */}
                            <div className="mt-6 pt-4 border-t border-border">
                                <div className="flex items-center justify-between text-xs text-foreground/40">
                                    <span className="flex items-center gap-1">
                                        <Shield className="w-3.5 h-3.5" /> Contract
                                    </span>
                                    <a
                                        href={`https://basescan.org/address/${campaign.contractAddress}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-mono hover:text-primary flex items-center gap-1"
                                    >
                                        {shortenAddress(campaign.contractAddress)}
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
}
