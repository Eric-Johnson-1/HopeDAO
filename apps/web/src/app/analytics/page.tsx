"use client";

import { motion } from "framer-motion";

/**
 * Analytics Page — Public platform statistics showing donation metrics, campaign data,
 * and transparent fund flow visualization.
 */

// ==================== Mock Data ====================

const STATS = [
    { label: "Total Raised", value: "$2.4M", change: "+12% this month", icon: "💰" },
    { label: "Active Campaigns", value: "127", change: "+8 this week", icon: "📋" },
    { label: "Unique Donors", value: "14,283", change: "+340 this month", icon: "👥" },
    { label: "Funds Released", value: "$1.8M", change: "75% of raised", icon: "✅" },
];

const CATEGORIES_DATA = [
    { name: "Medical", campaigns: 52, raised: "$980K", color: "bg-red-400" },
    { name: "Education", campaigns: 31, raised: "$420K", color: "bg-blue-400" },
    { name: "Disaster Relief", campaigns: 18, raised: "$380K", color: "bg-amber-400" },
    { name: "Community", campaigns: 15, raised: "$320K", color: "bg-emerald-400" },
    { name: "Environment", campaigns: 8, raised: "$180K", color: "bg-green-400" },
    { name: "Other", campaigns: 3, raised: "$120K", color: "bg-purple-400" },
];

const MONTHLY_DATA = [
    { month: "Jul", donations: 85, campaigns: 12 },
    { month: "Aug", donations: 120, campaigns: 18 },
    { month: "Sep", donations: 95, campaigns: 15 },
    { month: "Oct", donations: 180, campaigns: 22 },
    { month: "Nov", donations: 210, campaigns: 28 },
    { month: "Dec", donations: 260, campaigns: 32 },
];

const TOP_CAMPAIGNS = [
    { name: "Emergency Surgery for Maria", raised: "$45,200", donors: 892, completion: 90 },
    { name: "School Rebuild After Earthquake", raised: "$38,700", donors: 1204, completion: 77 },
    { name: "Clean Water for Rural Village", raised: "$22,100", donors: 543, completion: 65 },
    { name: "Community Health Clinic Setup", raised: "$18,500", donors: 312, completion: 55 },
    { name: "Scholarship Fund for Orphans", raised: "$15,800", donors: 278, completion: 42 },
];

// ==================== Component ====================

export default function AnalyticsPage() {
    const maxDonations = Math.max(...MONTHLY_DATA.map((d) => d.donations));
    const maxCategoryRaised = 980; // For scaling bar charts

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
                    <h1 className="text-4xl font-bold mb-2">
                        Platform <span className="text-gradient">Analytics</span>
                    </h1>
                    <p className="text-foreground/60">
                        Full transparency — every dollar tracked on-chain
                    </p>
                </motion.div>

                {/* Key Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                    {STATS.map((stat, i) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="card-glass p-5 rounded-2xl"
                        >
                            <div className="text-2xl mb-2">{stat.icon}</div>
                            <div className="text-3xl font-bold">{stat.value}</div>
                            <div className="text-sm text-foreground/50">{stat.label}</div>
                            <div className="text-xs text-primary mt-1">{stat.change}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
                    {/* Monthly Donations Chart */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="card-glass p-6 rounded-2xl"
                    >
                        <h2 className="text-lg font-semibold mb-6">Monthly Donations (K USDC)</h2>
                        <div className="flex items-end gap-3 h-48">
                            {MONTHLY_DATA.map((d) => (
                                <div key={d.month} className="flex-1 flex flex-col items-center gap-2">
                                    <span className="text-xs text-foreground/50">{d.donations}K</span>
                                    <motion.div
                                        initial={{ height: 0 }}
                                        animate={{ height: `${(d.donations / maxDonations) * 100}%` }}
                                        transition={{ delay: 0.3, duration: 0.6 }}
                                        className="w-full bg-gradient-to-t from-primary to-primary/50 rounded-t-lg min-h-[4px]"
                                    />
                                    <span className="text-xs text-foreground/40">{d.month}</span>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* By Category */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="card-glass p-6 rounded-2xl"
                    >
                        <h2 className="text-lg font-semibold mb-6">Donations by Category</h2>
                        <div className="space-y-4">
                            {CATEGORIES_DATA.map((cat) => (
                                <div key={cat.name}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-medium">{cat.name}</span>
                                        <span className="text-foreground/50">
                                            {cat.raised} • {cat.campaigns} campaigns
                                        </span>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-2">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{
                                                width: `${(parseFloat(cat.raised.replace(/[$K,]/g, "")) / maxCategoryRaised) * 100}%`,
                                            }}
                                            transition={{ delay: 0.5, duration: 0.6 }}
                                            className={`h-2 rounded-full ${cat.color}`}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>

                {/* Top Campaigns Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card-glass p-6 rounded-2xl"
                >
                    <h2 className="text-lg font-semibold mb-6">Top Campaigns</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-foreground/40 border-b border-border">
                                    <th className="text-left pb-3 font-medium">#</th>
                                    <th className="text-left pb-3 font-medium">Campaign</th>
                                    <th className="text-right pb-3 font-medium">Raised</th>
                                    <th className="text-right pb-3 font-medium">Donors</th>
                                    <th className="text-right pb-3 font-medium">Progress</th>
                                </tr>
                            </thead>
                            <tbody>
                                {TOP_CAMPAIGNS.map((c, i) => (
                                    <tr key={c.name} className="border-b border-border/50 last:border-0">
                                        <td className="py-3 text-foreground/40">{i + 1}</td>
                                        <td className="py-3 font-medium">{c.name}</td>
                                        <td className="py-3 text-right text-primary font-medium">{c.raised}</td>
                                        <td className="py-3 text-right text-foreground/60">{c.donors.toLocaleString()}</td>
                                        <td className="py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <div className="w-16 bg-muted rounded-full h-1.5">
                                                    <div
                                                        className="bg-primary h-1.5 rounded-full"
                                                        style={{ width: `${c.completion}%` }}
                                                    />
                                                </div>
                                                <span className="text-foreground/50 w-8">{c.completion}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

                {/* Transparency Note */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="mt-8 text-center text-sm text-foreground/40"
                >
                    💡 All data is verified on-chain. View the{" "}
                    <a href="#" className="text-primary hover:underline">
                        smart contract
                    </a>{" "}
                    on BaseScan.
                </motion.div>
            </div>
        </div>
    );
}
