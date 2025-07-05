import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "./button";

// ==================== Skeleton ====================

/** Loading skeleton with pulse animation. */
export const Skeleton = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className, ...props }, ref) => (
        <div
            ref={ref}
            className={cn("animate-pulse rounded-xl bg-muted", className)}
            {...props}
        />
    ),
);
Skeleton.displayName = "Skeleton";

/** Skeleton card — full card loading placeholder. */
export function SkeletonCard() {
    return (
        <div className="card-glass rounded-2xl p-6 space-y-4">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
            <div className="flex justify-between pt-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-24" />
            </div>
        </div>
    );
}

/** Skeleton stat — stat card loading placeholder. */
export function SkeletonStat() {
    return (
        <div className="card-glass rounded-2xl p-5 space-y-3">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-3 w-16" />
        </div>
    );
}
