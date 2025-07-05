import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "./button";

// ==================== Stat Card ====================

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
    /** Icon or emoji. */
    icon: ReactNode;
    /** Main stat value. */
    value: string;
    /** Label below value. */
    label: string;
    /** Optional change indicator (e.g., "+12%"). */
    change?: string;
    /** Change direction for color coding. */
    trend?: "up" | "down" | "neutral";
}

/** Stat display card for dashboards and analytics. */
export const StatCard = forwardRef<HTMLDivElement, StatCardProps>(
    ({ className, icon, value, label, change, trend = "neutral", ...props }, ref) => {
        const trendColor = {
            up: "text-emerald-400",
            down: "text-red-400",
            neutral: "text-foreground/40",
        };

        return (
            <div
                ref={ref}
                className={cn("card-glass p-5 rounded-2xl", className)}
                {...props}
            >
                <div className="text-2xl mb-2">{icon}</div>
                <div className="text-3xl font-bold">{value}</div>
                <div className="text-sm text-foreground/50">{label}</div>
                {change && (
                    <div className={cn("text-xs mt-1", trendColor[trend])}>{change}</div>
                )}
            </div>
        );
    },
);
StatCard.displayName = "StatCard";
