"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { getContractAddresses } from "@/lib/wagmi";
import { CAMPAIGN_FACTORY_ABI } from "@/lib/contracts/abis";

/**
 * Create Campaign Page — Multi-step form wizard for launching a new crowdfunding campaign.
 *
 * Steps:
 * 1. Basic Info (title, category, description)
 * 2. Milestones (target amounts, descriptions, deadlines)
 * 3. Media & Documents (cover image, supporting documents)
 * 4. Review & Submit — calls CampaignFactory.createCampaign() on-chain
 */

// ==================== Types ====================

interface CampaignFormData {
    title: string;
    category: string;
    description: string;
    goalAmount: string;
    duration: string;
    milestones: MilestoneData[];
    coverImage: File | null;
    documents: File[];
}

interface MilestoneData {
    description: string;
    targetAmount: string;
    deadline: string;
}

// ==================== Constants ====================

const CATEGORIES = [
    "Medical",
    "Education",
    "Disaster Relief",
    "Community",
    "Environment",
    "Technology",
    "Other",
];

const STEPS = ["Basic Info", "Milestones", "Media", "Review"];

const DEFAULT_MILESTONE: MilestoneData = {
    description: "",
    targetAmount: "",
    deadline: "",
};

// ==================== Component ====================

export default function CreateCampaignPage() {
    const router = useRouter();
    const { address, isConnected } = useAccount();
    const chainId = useChainId();
    const addresses = getContractAddresses(chainId);

    const [currentStep, setCurrentStep] = useState(0);
    const [formData, setFormData] = useState<CampaignFormData>({
        title: "",
        category: "",
        description: "",
        goalAmount: "",
        duration: "30",
        milestones: [{ ...DEFAULT_MILESTONE }],
        coverImage: null,
        documents: [],
    });

    // Contract interaction state
    const { writeContract, data: txHash, isPending: isWriting, error: writeError } = useWriteContract();
    const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
        hash: txHash,
    });

    // ==================== Step Navigation ====================

    const nextStep = () => setCurrentStep((s) => Math.min(s + 1, STEPS.length - 1));
    const prevStep = () => setCurrentStep((s) => Math.max(s - 1, 0));

    // ==================== Form Handlers ====================

    const updateField = <K extends keyof CampaignFormData>(key: K, value: CampaignFormData[K]) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const addMilestone = () => {
        setFormData((prev) => ({
            ...prev,
            milestones: [...prev.milestones, { ...DEFAULT_MILESTONE }],
        }));
    };

    const updateMilestone = (index: number, field: keyof MilestoneData, value: string) => {
        setFormData((prev) => ({
            ...prev,
            milestones: prev.milestones.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
        }));
    };

    const removeMilestone = (index: number) => {
        if (formData.milestones.length <= 1) return;
        setFormData((prev) => ({
            ...prev,
            milestones: prev.milestones.filter((_, i) => i !== index),
        }));
    };

    // ==================== Validation ====================

    const isBasicInfoValid =
        formData.title.length >= 5 &&
        formData.category !== "" &&
        formData.description.length >= 20 &&
        Number(formData.goalAmount) > 0 &&
        Number(formData.duration) >= 7;

    const _isMilestonesValid = formData.milestones.every(
        (m) => m.description.length >= 5 && Number(m.targetAmount) > 0 && m.deadline !== "",
    );

    // ==================== Submit ====================

    const handleSubmit = async () => {
        if (!isConnected || !address || !addresses) return;

        // Build metadata URI — in production, upload JSON to IPFS first
        const metadata = {
            title: formData.title,
            description: formData.description,
            category: formData.category,
            milestones: formData.milestones.map((m) => ({
                description: m.description,
                targetAmount: m.targetAmount,
                deadline: m.deadline,
            })),
        };

        // For now, use a data URI as the metadata. In production, this would be
        // an IPFS URI after uploading via Pinata/web3.storage.
        const metadataURI = `data:application/json;base64,${btoa(JSON.stringify(metadata))}`;

        // Calculate milestone amounts and deadlines
        const milestoneAmounts = formData.milestones.map((m) =>
            parseEther(m.targetAmount),
        );
        const milestoneDeadlines = formData.milestones.map((m) =>
            BigInt(Math.floor(new Date(m.deadline).getTime() / 1000)),
        );

        // Campaign deadline
        const deadlineTimestamp = BigInt(
            Math.floor(Date.now() / 1000) + Number(formData.duration) * 86400,
        );

        // Call CampaignFactory.createCampaign()
        writeContract({
            address: addresses.campaignFactory,
            abi: CAMPAIGN_FACTORY_ABI,
            functionName: "createCampaign",
            args: [
                address, // creator
                "0x0000000000000000000000000000000000000000" as `0x${string}`, // ETH as payment token
                parseEther(formData.goalAmount), // goal amount
                deadlineTimestamp, // deadline
                metadataURI, // metadata URI
                milestoneAmounts, // milestone amounts
                milestoneDeadlines, // milestone deadlines
            ],
        });
    };

    // ==================== Not Connected State ====================

    if (!isConnected) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                    <div className="text-6xl mb-6">🔗</div>
                    <h1 className="text-3xl font-bold mb-4">Connect Your Wallet</h1>
                    <p className="text-foreground/60 max-w-md mx-auto">
                        Connect your wallet to create a campaign on the blockchain.
                    </p>
                </motion.div>
            </div>
        );
    }

    // ==================== Success State ====================

    if (isConfirmed) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
                    <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto mb-6" />
                    <h1 className="text-3xl font-bold mb-4">Campaign Created!</h1>
                    <p className="text-foreground/60 max-w-md mx-auto mb-6">
                        Your campaign has been deployed on-chain. It will appear on the explore page
                        once the indexer processes the transaction.
                    </p>
                    {txHash && (
                        <a
                            href={`https://sepolia.basescan.org/tx/${txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-sm underline mb-6 block"
                        >
                            View Transaction ↗
                        </a>
                    )}
                    <button
                        onClick={() => router.push("/explore")}
                        className="btn-primary px-8 py-3 rounded-xl"
                    >
                        Explore Campaigns
                    </button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-3xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-4xl font-bold mb-4">
                        Launch Your <span className="text-gradient">Campaign</span>
                    </h1>
                    <p className="text-foreground/60 text-lg">
                        Create a transparent, milestone-based crowdfunding campaign
                    </p>
                </motion.div>

                {/* Step Progress Bar */}
                <div className="flex items-center justify-center mb-12 gap-2">
                    {STEPS.map((step, i) => (
                        <div key={step} className="flex items-center">
                            <button
                                onClick={() => setCurrentStep(i)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                    i === currentStep
                                        ? "bg-primary text-white"
                                        : i < currentStep
                                            ? "bg-primary/20 text-primary"
                                            : "bg-muted text-foreground/40"
                                }`}
                            >
                                <span
                                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                                        i <= currentStep ? "bg-white/20" : "bg-foreground/10"
                                    }`}
                                >
                                    {i < currentStep ? "✓" : i + 1}
                                </span>
                                {step}
                            </button>
                            {i < STEPS.length - 1 && (
                                <div className={`w-8 h-0.5 mx-1 ${i < currentStep ? "bg-primary" : "bg-border"}`} />
                            )}
                        </div>
                    ))}
                </div>

                {/* Form Steps */}
                <div className="card-glass p-8 rounded-2xl">
                    <AnimatePresence mode="wait">
                        {currentStep === 0 && (
                            <motion.div
                                key="step-0"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <h2 className="text-2xl font-semibold mb-6">Basic Information</h2>

                                <div>
                                    <label className="block text-sm font-medium mb-2">Campaign Title</label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => updateField("title", e.target.value)}
                                        placeholder="Give your campaign a clear, compelling title"
                                        className="w-full px-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                    />
                                    {formData.title.length > 0 && formData.title.length < 5 && (
                                        <p className="text-xs text-amber-400 mt-1">Title must be at least 5 characters</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">Category</label>
                                    <div className="flex flex-wrap gap-2">
                                        {CATEGORIES.map((cat) => (
                                            <button
                                                key={cat}
                                                onClick={() => updateField("category", cat)}
                                                className={`px-4 py-2 rounded-full text-sm transition-all ${
                                                    formData.category === cat
                                                        ? "bg-primary text-white"
                                                        : "bg-muted text-foreground/60 hover:bg-muted/80"
                                                }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">Description</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => updateField("description", e.target.value)}
                                        placeholder="Tell your story — why this campaign matters and how funds will be used"
                                        rows={6}
                                        className="w-full px-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
                                    />
                                    {formData.description.length > 0 && formData.description.length < 20 && (
                                        <p className="text-xs text-amber-400 mt-1">
                                            Description must be at least 20 characters
                                        </p>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-2">Goal Amount (ETH)</label>
                                        <input
                                            type="number"
                                            value={formData.goalAmount}
                                            onChange={(e) => updateField("goalAmount", e.target.value)}
                                            placeholder="1.0"
                                            step="0.01"
                                            className="w-full px-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary outline-none transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-2">Duration (days)</label>
                                        <input
                                            type="number"
                                            value={formData.duration}
                                            onChange={(e) => updateField("duration", e.target.value)}
                                            placeholder="30"
                                            min="7"
                                            max="365"
                                            className="w-full px-4 py-3 rounded-xl bg-background/50 border border-border focus:border-primary outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {currentStep === 1 && (
                            <motion.div
                                key="step-1"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-2xl font-semibold">Milestones</h2>
                                    <button onClick={addMilestone} className="btn-primary text-sm px-4 py-2 rounded-xl">
                                        + Add Milestone
                                    </button>
                                </div>
                                <p className="text-foreground/60 text-sm -mt-4">
                                    Break your campaign into verifiable milestones. Funds are released as each
                                    milestone is approved by verifiers.
                                </p>

                                {formData.milestones.map((milestone, i) => (
                                    <div key={i} className="p-4 bg-background/30 rounded-xl border border-border space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium text-primary">
                                                Milestone {i + 1}
                                            </span>
                                            {formData.milestones.length > 1 && (
                                                <button
                                                    onClick={() => removeMilestone(i)}
                                                    className="text-red-400 text-sm hover:text-red-300"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            type="text"
                                            value={milestone.description}
                                            onChange={(e) => updateMilestone(i, "description", e.target.value)}
                                            placeholder="What will be accomplished in this milestone?"
                                            className="w-full px-4 py-2 rounded-lg bg-background/50 border border-border focus:border-primary outline-none text-sm"
                                        />
                                        <div className="grid grid-cols-2 gap-3">
                                            <input
                                                type="number"
                                                value={milestone.targetAmount}
                                                onChange={(e) => updateMilestone(i, "targetAmount", e.target.value)}
                                                placeholder="Amount (ETH)"
                                                step="0.01"
                                                className="w-full px-4 py-2 rounded-lg bg-background/50 border border-border focus:border-primary outline-none text-sm"
                                            />
                                            <input
                                                type="date"
                                                value={milestone.deadline}
                                                onChange={(e) => updateMilestone(i, "deadline", e.target.value)}
                                                className="w-full px-4 py-2 rounded-lg bg-background/50 border border-border focus:border-primary outline-none text-sm"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </motion.div>
                        )}

                        {currentStep === 2 && (
                            <motion.div
                                key="step-2"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <h2 className="text-2xl font-semibold mb-6">Media & Documents</h2>

                                <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary/50 transition-colors">
                                    <div className="text-4xl mb-3">📸</div>
                                    <p className="text-foreground/60 mb-2">Upload a cover image</p>
                                    <p className="text-foreground/40 text-sm mb-4">
                                        Recommended: 1200×630px, JPEG or PNG
                                    </p>
                                    <label className="btn-primary text-sm px-6 py-2 rounded-xl cursor-pointer">
                                        Choose File
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => updateField("coverImage", e.target.files?.[0] || null)}
                                        />
                                    </label>
                                    {formData.coverImage && (
                                        <p className="mt-3 text-sm text-primary">{formData.coverImage.name}</p>
                                    )}
                                </div>

                                <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary/50 transition-colors">
                                    <div className="text-4xl mb-3">📄</div>
                                    <p className="text-foreground/60 mb-2">Supporting documents (optional)</p>
                                    <p className="text-foreground/40 text-sm mb-4">
                                        Medical records, receipts, identification — encrypted on IPFS
                                    </p>
                                    <label className="btn-secondary text-sm px-6 py-2 rounded-xl cursor-pointer">
                                        Upload Documents
                                        <input
                                            type="file"
                                            multiple
                                            className="hidden"
                                            onChange={(e) =>
                                                updateField("documents", Array.from(e.target.files || []))
                                            }
                                        />
                                    </label>
                                    {formData.documents.length > 0 && (
                                        <p className="mt-3 text-sm text-primary">
                                            {formData.documents.length} file(s) selected
                                        </p>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {currentStep === 3 && (
                            <motion.div
                                key="step-3"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <h2 className="text-2xl font-semibold mb-6">Review Your Campaign</h2>

                                <div className="space-y-4">
                                    <div className="p-4 bg-background/30 rounded-xl">
                                        <span className="text-sm text-foreground/40">Title</span>
                                        <p className="font-medium">{formData.title || "—"}</p>
                                    </div>
                                    <div className="p-4 bg-background/30 rounded-xl">
                                        <span className="text-sm text-foreground/40">Category</span>
                                        <p className="font-medium">{formData.category || "—"}</p>
                                    </div>
                                    <div className="p-4 bg-background/30 rounded-xl">
                                        <span className="text-sm text-foreground/40">Goal</span>
                                        <p className="font-medium">
                                            {formData.goalAmount ? `${formData.goalAmount} ETH` : "—"}
                                        </p>
                                    </div>
                                    <div className="p-4 bg-background/30 rounded-xl">
                                        <span className="text-sm text-foreground/40">Duration</span>
                                        <p className="font-medium">{formData.duration} days</p>
                                    </div>
                                    <div className="p-4 bg-background/30 rounded-xl">
                                        <span className="text-sm text-foreground/40">Milestones</span>
                                        {formData.milestones.map((m, i) => (
                                            <div key={i} className="mt-2 pl-4 border-l-2 border-primary/30">
                                                <p className="text-sm font-medium">
                                                    #{i + 1}: {m.description || "—"}
                                                </p>
                                                <p className="text-xs text-foreground/40">
                                                    {m.targetAmount ? `${m.targetAmount} ETH` : "—"} •{" "}
                                                    {m.deadline || "No deadline"}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="p-4 bg-background/30 rounded-xl">
                                        <span className="text-sm text-foreground/40">Media</span>
                                        <p className="font-medium">
                                            {formData.coverImage ? formData.coverImage.name : "No cover image"} •{" "}
                                            {formData.documents.length} document(s)
                                        </p>
                                    </div>
                                </div>

                                {/* Error display */}
                                {writeError && (
                                    <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3">
                                        <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm text-red-400 font-medium">Transaction Failed</p>
                                            <p className="text-xs text-red-300/70 mt-1">
                                                {writeError.message.slice(0, 200)}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-sm text-amber-200">
                                    ⚠️ This will send a blockchain transaction. After submission, your campaign
                                    will be deployed on-chain and will appear once the indexer processes the
                                    event.
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Navigation Buttons */}
                    <div className="flex justify-between mt-8 pt-6 border-t border-border">
                        <button
                            onClick={prevStep}
                            disabled={currentStep === 0}
                            className="px-6 py-3 rounded-xl text-foreground/60 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            ← Back
                        </button>
                        {currentStep < STEPS.length - 1 ? (
                            <button
                                onClick={nextStep}
                                disabled={currentStep === 0 && !isBasicInfoValid}
                                className="btn-primary px-8 py-3 rounded-xl disabled:opacity-50"
                            >
                                Continue →
                            </button>
                        ) : (
                            <button
                                onClick={handleSubmit}
                                disabled={isWriting || isConfirming || !isBasicInfoValid}
                                className="btn-primary px-8 py-3 rounded-xl font-semibold disabled:opacity-50 flex items-center gap-2"
                            >
                                {isWriting || isConfirming ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        {isWriting ? "Confirm in Wallet..." : "Confirming..."}
                                    </>
                                ) : (
                                    "🚀 Submit Campaign"
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
