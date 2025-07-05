"use client";

import { motion } from "framer-motion";
import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "./button";

// ==================== Progress Bar ====================

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
    /** Progress value from 0 to 100. */
    value: number;
    /** Show percentage label. */
    showLabel?: boolean;
    /** Height variant. */
    size?: "sm" | "md" | "lg";
    /** Color variant. */
    color?: "primary" | "success" | "warning" | "danger";
}

const sizeClasses = {
    sm: "h-1.5",
    md: "h-2.5",
    lg: "h-4",
};

const colorClasses = {
    primary: "bg-primary",
    success: "bg-emerald-400",
    warning: "bg-amber-400",
    danger: "bg-red-400",
};

/** Animated progress bar with optional label. */
export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(
    ({ className, value, showLabel = false, size = "md", color = "primary", ...props }, ref) => {
        const clampedValue = Math.min(100, Math.max(0, value));

        return (
            <div ref={ref} className={cn("w-full", className)} {...props}>
                {showLabel && (
                    <div className="flex justify-between text-sm mb-1">
                        <span className="text-foreground/60">Progress</span>
                        <span className="font-medium">{clampedValue.toFixed(0)}%</span>
                    </div>
                )}
                <div className={cn("w-full bg-muted rounded-full overflow-hidden", sizeClasses[size])}>
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${clampedValue}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className={cn("h-full rounded-full", colorClasses[color])}
                    />
                </div>
            </div>
        );
    },
);
ProgressBar.displayName = "ProgressBar";
