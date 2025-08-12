"use client";

import { motion } from "framer-motion";

/**
 * About Page — HopeDAO mission, values, roadmap timeline, and team overview.
 */

// ==================== Data ====================

const VALUES = [
    {
        icon: "🔍",
        title: "Full Transparency",
        description: "Every donation, milestone, and fund release is recorded on-chain for public verification.",
    },
    {
        icon: "🤝",
        title: "Community Governance",
        description: "HOPE token holders govern the platform — from project approvals to protocol upgrades.",
    },
    {
        icon: "🛡️",
        title: "Anti-Fraud Protection",
        description: "Three-tier verification (AI + Verifiers + DAO vote) ensures only genuine campaigns go live.",
    },
    {
        icon: "♿",
        title: "Accessible to All",
        description: "Account abstraction + gas sponsorship means anyone can participate, no crypto expertise needed.",
    },
    {
        icon: "🌐",
        title: "Decentralized & Censorship-Resistant",
        description: "No single entity can censor or shut down a legitimate campaign. The DAO decides.",
    },
    {
        icon: "📊",
        title: "Quadratic Funding",
        description: "Matching funds amplify projects with broad community support, not just large individual donors.",
    },
];

const ROADMAP = [
    {
        phase: "Phase 0",
        title: "Foundation",
        period: "Month 1-2",
        status: "in-progress" as const,
        items: [
            "Project document & architecture design",
            "Smart contract development (Campaign, Treasury, Token)",
            "Frontend scaffold (Next.js + Wagmi)",
            "Foundry testing framework",
        ],
    },
    {
        phase: "Phase 1",
        title: "MVP",
        period: "Month 3-4",
        status: "upcoming" as const,
        items: [
            "Full campaign lifecycle (Create → Fund → Milestone Release)",
            "Basic DAO governance (Proposals + Voting)",
            "ERC-4337 Account Abstraction",
            "Paymaster gas sponsorship",
            "Testnet deployment",
        ],
    },
    {
        phase: "Phase 2",
        title: "Enhanced Features",
        period: "Month 5-6",
        status: "upcoming" as const,
        items: [
            "Verifier node system",
            "Quadratic funding mechanism",
            "Donation receipt NFTs",
            "Fiat on-ramp integration",
            "Privacy (ZK proofs)",
            "First security audit",
        ],
    },
    {
        phase: "Phase 3",
        title: "Production Ready",
        period: "Month 7-8",
        status: "upcoming" as const,
        items: [
            "Mainnet deployment (Base L2)",
            "Second security audit",
            "Bug bounty program",
            "Community testing & iteration",
            "Official launch 🚀",
        ],
    },
];

// ==================== Component ====================

export default function AboutPage() {
    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-5xl mx-auto">
                {/* Hero */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-16"
                >
                    <h1 className="text-5xl font-bold mb-6">
                        About <span className="text-gradient">HopeDAO</span>
                    </h1>
                    <p className="text-xl text-foreground/60 max-w-2xl mx-auto leading-relaxed">
                        A decentralized mutual aid crowdfunding platform where every donation is transparent,
                        every milestone is verified, and the community governs together.
                    </p>
                </motion.div>

                {/* Mission Statement */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="card-glass p-8 rounded-2xl mb-16 text-center"
                >
                    <h2 className="text-2xl font-bold mb-4">🌍 Our Mission</h2>
                    <p className="text-lg text-foreground/70 max-w-3xl mx-auto leading-relaxed">
                        HopeDAO leverages blockchain technology to revolutionize charitable giving. We believe
                        that transparency and accountability are the foundations of trust. By combining
                        milestone-based fund releases, DAO governance, and zero-knowledge privacy proofs, we
                        ensure that every donation reaches those who truly need it — while protecting the
                        dignity of recipients.
                    </p>
                </motion.div>

                {/* Core Values */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mb-16"
                >
                    <h2 className="text-3xl font-bold text-center mb-10">Core Values</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {VALUES.map((value, i) => (
                            <motion.div
                                key={value.title}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 + i * 0.1 }}
                                className="card-glass p-6 rounded-2xl hover:shadow-lg transition-shadow"
                            >
                                <div className="text-3xl mb-3">{value.icon}</div>
                                <h3 className="text-lg font-semibold mb-2">{value.title}</h3>
                                <p className="text-sm text-foreground/60">{value.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>

                {/* Roadmap */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="mb-16"
                >
                    <h2 className="text-3xl font-bold text-center mb-10">Roadmap</h2>
                    <div className="relative">
                        {/* Vertical line */}
                        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-primary/50 to-border" />

                        <div className="space-y-8">
                            {ROADMAP.map((phase, i) => (
                                <motion.div
                                    key={phase.phase}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.6 + i * 0.15 }}
                                    className="relative pl-16"
                                >
                                    {/* Dot */}
                                    <div
                                        className={`absolute left-4 w-5 h-5 rounded-full border-2 ${phase.status === "in-progress"
                                                ? "bg-primary border-primary animate-pulse"
                                                : "bg-background border-border"
                                            }`}
                                    />

                                    <div className="card-glass p-6 rounded-2xl">
                                        <div className="flex items-center gap-3 mb-3">
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-medium ${phase.status === "in-progress"
                                                        ? "bg-primary/20 text-primary"
                                                        : "bg-muted text-foreground/50"
                                                    }`}
                                            >
                                                {phase.phase}
                                            </span>
                                            <span className="text-sm text-foreground/40">{phase.period}</span>
                                        </div>
                                        <h3 className="text-xl font-semibold mb-3">{phase.title}</h3>
                                        <ul className="space-y-1">
                                            {phase.items.map((item) => (
                                                <li key={item} className="text-sm text-foreground/60 flex items-start gap-2">
                                                    <span className="text-primary mt-0.5">▸</span>
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.0 }}
                    className="text-center card-glass p-10 rounded-2xl"
                >
                    <h2 className="text-3xl font-bold mb-4">Join the Movement</h2>
                    <p className="text-foreground/60 mb-6 max-w-xl mx-auto">
                        Whether you&apos;re a donor, a project creator, or a community verifier — there&apos;s a
                        place for you in HopeDAO.
                    </p>
                    <div className="flex gap-4 justify-center">
                        <a href="/explore" className="btn-primary px-8 py-3 rounded-xl font-medium">
                            Explore Campaigns
                        </a>
                        <a
                            href="https://github.com/HopeDAO"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary px-8 py-3 rounded-xl font-medium"
                        >
                            View on GitHub
                        </a>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
