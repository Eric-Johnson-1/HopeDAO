"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { useDonate } from "@/lib/contracts/hooks";

// ==================== Types ====================

interface DonationFormProps {
    /** Campaign contract address. */
    campaignAddress: `0x${string}`;
    /** Campaign title for display. */
    campaignTitle: string;
    /** Current total raised for display. */
    totalRaised?: string;
    /** Goal amount for display. */
    goalAmount?: string;
}

// ==================== Suggested Amounts ====================

const SUGGESTED_AMOUNTS = ["0.01", "0.05", "0.1", "0.5", "1.0"];

// ==================== Component ====================

/**
 * Wagmi-connected donation form for campaign detail pages.
 * Handles wallet connection check, amount input, and contract interaction.
 */
export function DonationForm({ campaignAddress, campaignTitle: _campaignTitle, totalRaised, goalAmount }: DonationFormProps) {
    const [amount, setAmount] = useState("");
    const { isConnected } = useAccount();
    const { donate, isPending, isSuccess, isError, error } = useDonate();

    const handleDonate = () => {
        if (!amount || parseFloat(amount) <= 0) return;
        donate(campaignAddress, amount);
    };

    return (
        <div className="card-glass rounded-2xl p-6 space-y-4">
            <h3 className="font-semibold text-lg">Support this campaign</h3>

            {/* Stats */}
            {totalRaised && goalAmount && (
                <div className="flex justify-between text-sm text-foreground/60">
                    <span>Raised: {totalRaised} ETH</span>
                    <span>Goal: {goalAmount} ETH</span>
                </div>
            )}

            {/* Suggested amounts */}
            <div className="flex flex-wrap gap-2">
                {SUGGESTED_AMOUNTS.map((suggested) => (
                    <button
                        key={suggested}
                        type="button"
                        onClick={() => setAmount(suggested)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${amount === suggested
                                ? "bg-primary text-white"
                                : "bg-muted hover:bg-muted/80 text-foreground/60"
                            }`}
                    >
                        {suggested} ETH
                    </button>
                ))}
            </div>

            {/* Custom amount input */}
            <div className="relative">
                <input
                    type="number"
                    step="0.001"
                    min="0"
                    placeholder="Custom amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 pr-14 text-foreground placeholder:text-foreground/30 focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/40 text-sm">
                    ETH
                </span>
            </div>

            {/* Donate button */}
            {isConnected ? (
                <Button
                    variant="gradient"
                    size="lg"
                    className="w-full"
                    onClick={handleDonate}
                    isLoading={isPending}
                    disabled={!amount || parseFloat(amount) <= 0}
                >
                    {isPending ? "Confirming..." : `Donate ${amount || "0"} ETH`}
                </Button>
            ) : (
                <Button variant="secondary" size="lg" className="w-full" disabled>
                    Connect wallet to donate
                </Button>
            )}

            {/* Status messages */}
            {isSuccess && (
                <div className="bg-emerald-500/10 text-emerald-400 rounded-xl p-3 text-sm text-center">
                    🎉 Donation successful! Thank you for your generosity.
                </div>
            )}
            {isError && (
                <div className="bg-red-500/10 text-red-400 rounded-xl p-3 text-sm text-center">
                    ❌ Transaction failed: {error?.message?.slice(0, 100) || "Unknown error"}
                </div>
            )}
        </div>
    );
}
