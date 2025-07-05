"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";

// ==================== Types ====================

export interface CampaignCardData {
    /** On-chain campaign ID. */
    id: number;
    /** Campaign title. */
    title: string;
    /** Short description. */
    description: string;
    /** Category tag (e.g. "Medical", "Education"). */
    category: string;
    /** Creator wallet address. */
    creator: string;
    /** Goal amount in ETH (display string). */
    goal: string;
    /** Amount raised in ETH (display string). */
    raised: string;
    /** Number of donors. */
    donors: number;
    /** Progress percentage (0-100). */
    progress: number;
    /** Days remaining. */
    daysLeft: number;
    /** Campaign status. */
    status: "active" | "completed" | "cancelled" | "expired";
    /** Cover image URL. */
    imageUrl?: string;
}

// ==================== Status Mapping ====================

const statusBadge = {
    active: { variant: "success" as const, label: "Active" },
    completed: { variant: "info" as const, label: "Completed" },
    cancelled: { variant: "danger" as const, label: "Cancelled" },
    expired: { variant: "warning" as const, label: "Expired" },
};

// ==================== Component ====================

interface CampaignCardProps {
    campaign: CampaignCardData;
    /** Animation delay index for staggered loading. */
    index?: number;
}

/**
 * Reusable campaign card for Explore, Dashboard, and search results.
 * Shows key metrics (raised, progress, donors, days left) and links to detail page.
 */
export function CampaignCard({ campaign, index = 0 }: CampaignCardProps) {
    const { id, title, description, category, goal, raised, donors, progress, daysLeft, status } = campaign;
    const badge = statusBadge[status];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
        >
            <Link href={`/campaign/${id}`} className="block group">
                <div className="card-glass rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1">
                    {/* Image */}
                    <div className="h-44 bg-gradient-to-br from-primary/20 to-purple-500/20 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                        <div className="absolute top-3 left-3 flex gap-2">
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                            <Badge variant="muted">{category}</Badge>
                        </div>
                        {daysLeft > 0 && status === "active" && (
                            <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded-lg backdrop-blur-sm">
                                {daysLeft}d left
                            </div>
                        )}
                    </div>

                    {/* Content */}
                    <div className="p-5">
                        <h3 className="font-semibold text-lg mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                            {title}
                        </h3>
                        <p className="text-sm text-foreground/50 line-clamp-2 mb-4">
                            {description}
                        </p>

                        {/* Progress */}
                        <ProgressBar value={progress} size="sm" className="mb-3" />

                        {/* Stats */}
                        <div className="flex justify-between text-sm">
                            <div>
                                <span className="font-semibold text-primary">{raised}</span>
                                <span className="text-foreground/40"> / {goal}</span>
                            </div>
                            <div className="text-foreground/40">
                                {donors} donor{donors !== 1 ? "s" : ""}
                            </div>
                        </div>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
}
