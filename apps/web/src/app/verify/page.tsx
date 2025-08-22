"use client";

import { motion } from "framer-motion";
import { Shield, Star, AlertTriangle, CheckCircle, Clock, FileSearch, Coins, Users } from "lucide-react";

// ==================== Mock Data ====================

/** Mock pending campaigns awaiting verification. */
const PENDING_CAMPAIGNS = [
  {
    id: 1,
    title: "Emergency Surgery for Maria's Daughter",
    creator: "0x1234...abcd",
    category: "Medical",
    goalAmount: "$25,000",
    submittedAt: "2 hours ago",
    riskScore: "Low",
    evidenceCount: 4,
  },
  {
    id: 2,
    title: "Rebuild After Flood Damage",
    creator: "0x5678...efgh",
    category: "Disaster Relief",
    goalAmount: "$15,000",
    submittedAt: "5 hours ago",
    riskScore: "Medium",
    evidenceCount: 3,
  },
  {
    id: 3,
    title: "College Tuition for Orphaned Student",
    creator: "0x9abc...ijkl",
    category: "Education",
    goalAmount: "$8,000",
    submittedAt: "1 day ago",
    riskScore: "Low",
    evidenceCount: 6,
  },
];

/** Mock verifier stats. */
const VERIFIER_STATS = [
  { label: "Stake Balance", value: "5,200 HOPE", icon: Coins, trend: "+200 this week" },
  { label: "Reputation Score", value: "8,450", icon: Star, trend: "Top 15%​​​ among verifiers" },
  { label: "Campaigns Verified", value: "34", icon: CheckCircle, trend: "+3 this month" },
  { label: "Pending Reviews", value: "3", icon: Clock, trend: "Assigned to you" },
];

const riskColors = {
  Low: "text-emerald-400 bg-emerald-500/10",
  Medium: "text-amber-400 bg-amber-500/10",
  High: "text-red-400 bg-red-500/10",
};

// ==================== Component ====================

/**
 * Verifier Dashboard — private page for registered verification nodes.
 *
 * Shows:
 * - Verifier stats (stake, reputation, verified count, pending)
 * - Queue of campaigns awaiting verification
 * - Review action buttons
 *
 * Per 项目文档 §8.1: /verify — 验证节点面板（验证节点专用）
 */
export default function VerifyPage() {
  return (
    <div className="relative min-h-screen">
      <div className="fixed inset-0 -z-10 bg-mesh" />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="h-8 w-8 text-primary-500" />
            <h1 className="font-heading text-4xl font-bold">
              Verifier <span className="text-gradient">Dashboard</span>
            </h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Review and verify campaign submissions. Your stake and reputation are at stake.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {VERIFIER_STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card p-5"
            >
              <stat.icon className="mb-2 h-5 w-5 text-primary-500" />
              <div className="font-heading text-2xl font-bold">{stat.value}</div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
              <div className="mt-1 text-xs text-foreground/40">{stat.trend}</div>
            </motion.div>
          ))}
        </div>

        {/* Pending Reviews Section */}
        <div className="mb-6">
          <h2 className="font-heading text-2xl font-bold flex items-center gap-2">
            <FileSearch className="h-6 w-6 text-primary-500" />
            Pending Reviews
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Campaigns assigned to you for verification. Review evidence and cast your verdict.
          </p>
        </div>

        <div className="space-y-4">
          {PENDING_CAMPAIGNS.map((campaign, i) => (
            <motion.div
              key={campaign.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-card p-6 transition-shadow hover:shadow-card-hover"
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                {/* Campaign Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${riskColors[campaign.riskScore as keyof typeof riskColors]}`}>
                      {campaign.riskScore === "Low" ? "✓" : campaign.riskScore === "Medium" ? "⚠" : "⚡"}{" "}
                      {campaign.riskScore} Risk
                    </span>
                    <span className="text-xs text-muted-foreground">#{campaign.id}</span>
                    <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs">{campaign.category}</span>
                  </div>
                  <h3 className="text-lg font-bold">{campaign.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>Creator: {campaign.creator}</span>
                    <span>Goal: {campaign.goalAmount}</span>
                    <span>{campaign.evidenceCount} evidence files</span>
                    <span>Submitted {campaign.submittedAt}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button className="flex items-center gap-1.5 rounded-lg bg-primary-500/20 px-5 py-2.5 text-sm font-medium text-primary-500 transition-all hover:bg-primary-500 hover:text-white">
                    <CheckCircle className="h-4 w-4" />
                    Approve
                  </button>
                  <button className="flex items-center gap-1.5 rounded-lg bg-red-500/20 px-5 py-2.5 text-sm font-medium text-red-400 transition-all hover:bg-red-500 hover:text-white">
                    <AlertTriangle className="h-4 w-4" />
                    Flag
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Guidelines */}
        <div className="mt-10 glass-card p-6">
          <h3 className="font-heading text-lg font-bold mb-3 flex items-center gap-2">
            <Users className="h-5 w-5 text-primary-500" />
            Verification Guidelines
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary-500">•</span>
              Cross-verify all supporting documents (medical reports, receipts, ID verification).
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary-500">•</span>
              Flag campaigns with inconsistent information — 2/3 verifier consensus is required.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary-500">•</span>
              Dishonest verifications will result in stake slashing and reputation loss.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary-500">•</span>
              Successful verifications earn HOPE token rewards and reputation points.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
