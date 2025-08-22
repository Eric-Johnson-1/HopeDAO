'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
    Heart, Shield, Users, TrendingUp, ArrowRight,
    CheckCircle, Coins, Vote, Eye,
} from 'lucide-react';

/** Platform statistics for the hero section. */
const STATS = [
    { label: 'Total Raised', value: '$2.4M+', icon: Coins },
    { label: 'Campaigns Funded', value: '156', icon: Heart },
    { label: 'Community Members', value: '12.8K', icon: Users },
    { label: 'DAO Proposals', value: '89', icon: Vote },
];

/** Core features showcase. */
const FEATURES = [
    {
        icon: Eye,
        title: 'Fully Transparent',
        description: 'Every donation, every expense, every decision is recorded on-chain. Audit the complete fund flow in real-time.',
        gradient: 'from-emerald-500 to-teal-500',
    },
    {
        icon: Users,
        title: 'Community Governed',
        description: 'DAO-driven governance ensures projects are reviewed, approved, and monitored by the community, not a centralized entity.',
        gradient: 'from-blue-500 to-cyan-500',
    },
    {
        icon: Shield,
        title: 'Milestone-Based Release',
        description: 'Funds are released in stages as milestones are verified, preventing misuse and ensuring accountability.',
        gradient: 'from-amber-500 to-orange-500',
    },
    {
        icon: TrendingUp,
        title: 'Quadratic Funding',
        description: 'Matching pools amplify small donations, ensuring projects with broad community support receive the most funding.',
        gradient: 'from-purple-500 to-pink-500',
    },
];

/** How it works steps. */
const STEPS = [
    { step: '01', title: 'Create a Campaign', description: 'Submit your story with milestones. Our 3-stage verification (AI → Verifiers → DAO Vote) ensures authenticity.' },
    { step: '02', title: 'Community Review', description: 'Verified campaigns go live for community voting. Our DAO governance ensures fair, transparent approval.' },
    { step: '03', title: 'Receive Donations', description: 'Donors contribute ETH or stablecoins. Quadratic funding matching pools amplify every contribution.' },
    { step: '04', title: 'Milestone Release', description: 'Submit evidence for each milestone. Once verified, funds are automatically released by the smart contract.' },
];

/**
 * Home page component with hero section, statistics, features, and how-it-works flow.
 */
export default function HomePage() {
    return (
        <div className="relative overflow-hidden">
            {/* Background Effects */}
            <div className="fixed inset-0 -z-10 bg-mesh" />
            <div className="fixed inset-0 -z-10 bg-grid opacity-50 dark:opacity-30" />

            {/* ==================== Hero Section ==================== */}
            <section className="relative px-4 pb-20 pt-24 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    <div className="flex flex-col items-center text-center">
                        {/* Badge */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-500/20 bg-primary-500/10 px-4 py-1.5 text-sm text-primary-500"
                        >
                            <CheckCircle className="h-4 w-4" />
                            <span>Built on Base L2 — Fast & Low Cost</span>
                        </motion.div>

                        {/* Heading */}
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="font-heading text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl"
                        >
                            Transparent Crowdfunding
                            <br />
                            <span className="text-gradient">Powered by Community</span>
                        </motion.h1>

                        {/* Subtitle */}
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl"
                        >
                            HopeDAO eliminates the trust crisis in crowdfunding. Every donation is traceable
                            on-chain, funds are released through milestones, and all decisions are community-driven.
                        </motion.p>

                        {/* CTA Buttons */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                            className="mt-8 flex flex-wrap items-center justify-center gap-4"
                        >
                            <Link
                                href="/explore"
                                className="group flex items-center gap-2 rounded-2xl bg-gradient-to-r from-primary-500 to-primary-600 px-8 py-4 text-lg font-semibold text-white shadow-lg transition-all hover:from-primary-600 hover:to-primary-700 hover:shadow-xl glow"
                            >
                                Explore Campaigns
                                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                            </Link>
                            <Link
                                href="/campaign/create"
                                className="rounded-2xl border border-white/20 glass px-8 py-4 text-lg font-semibold transition-all hover:border-primary-500/30 hover:bg-primary-500/5"
                            >
                                Start a Campaign
                            </Link>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* ==================== Stats Section ==================== */}
            <section className="relative px-4 py-16 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-5xl">
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        {STATS.map((stat, i) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: i * 0.1 }}
                                className="glass-card p-6 text-center"
                            >
                                <stat.icon className="mx-auto mb-2 h-6 w-6 text-primary-500" />
                                <div className="font-heading text-3xl font-bold">{stat.value}</div>
                                <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ==================== Features Section ==================== */}
            <section className="relative px-4 py-20 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    <div className="text-center">
                        <h2 className="font-heading text-3xl font-bold sm:text-4xl">
                            Why Choose <span className="text-gradient">HopeDAO</span>?
                        </h2>
                        <p className="mt-4 text-lg text-muted-foreground">
                            Built on blockchain technology with DAO governance to solve the fundamental trust
                            crisis in traditional crowdfunding.
                        </p>
                    </div>

                    <div className="mt-16 grid gap-8 sm:grid-cols-2">
                        {FEATURES.map((feature, i) => (
                            <motion.div
                                key={feature.title}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: i * 0.1 }}
                                className="group glass-card p-8 transition-all hover:shadow-card-hover"
                            >
                                <div
                                    className={`mb-4 inline-flex rounded-xl bg-gradient-to-br ${feature.gradient} p-3 text-white shadow-lg`}
                                >
                                    <feature.icon className="h-6 w-6" />
                                </div>
                                <h3 className="text-xl font-bold">{feature.title}</h3>
                                <p className="mt-2 text-muted-foreground">{feature.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ==================== How It Works Section ==================== */}
            <section className="relative px-4 py-20 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-5xl">
                    <div className="text-center">
                        <h2 className="font-heading text-3xl font-bold sm:text-4xl">
                            How It <span className="text-gradient">Works</span>
                        </h2>
                        <p className="mt-4 text-lg text-muted-foreground">
                            From campaign creation to milestone-based fund release — fully transparent and
                            community-driven.
                        </p>
                    </div>

                    <div className="mt-16 space-y-8">
                        {STEPS.map((step, i) => (
                            <motion.div
                                key={step.step}
                                initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: 0.1 }}
                                className="glass-card flex items-start gap-6 p-6 sm:p-8"
                            >
                                <div className="flex-shrink-0 font-heading text-4xl font-bold text-primary-500/30">
                                    {step.step}
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold">{step.title}</h3>
                                    <p className="mt-1 text-muted-foreground">{step.description}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ==================== CTA Section ==================== */}
            <section className="relative px-4 py-20 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-4xl text-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        className="glass-card bg-gradient-to-br from-primary-500/10 to-primary-600/5 p-12"
                    >
                        <h2 className="font-heading text-3xl font-bold sm:text-4xl">
                            Ready to Make a Difference?
                        </h2>
                        <p className="mt-4 text-lg text-muted-foreground">
                            Join thousands of community members who are revolutionizing charitable giving
                            through transparent, decentralized crowdfunding.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                            <Link
                                href="/explore"
                                className="rounded-2xl bg-gradient-to-r from-primary-500 to-primary-600 px-8 py-4 text-lg font-semibold text-white shadow-lg transition-all hover:shadow-xl glow"
                            >
                                Donate Now
                            </Link>
                            <Link
                                href="/campaign/create"
                                className="rounded-2xl border border-primary-500/30 px-8 py-4 text-lg font-semibold text-primary-500 transition-all hover:bg-primary-500/5"
                            >
                                Start a Campaign
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </section>
        </div>
    );
}
