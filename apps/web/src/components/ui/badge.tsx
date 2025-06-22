import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "./button";

// ==================== Badge ====================

const badgeVariants = cva(
    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
    {
        variants: {
            variant: {
                default: "bg-primary/10 text-primary",
                success: "bg-emerald-500/10 text-emerald-400",
                warning: "bg-amber-500/10 text-amber-400",
                danger: "bg-red-500/10 text-red-400",
                info: "bg-blue-500/10 text-blue-400",
                muted: "bg-muted text-foreground/50",
            },
        },
        defaultVariants: {
            variant: "default",
        },
    },
);

export interface BadgeProps
    extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> { }

/** Colored badge for status and labels. */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
    ({ className, variant, ...props }, ref) => (
        <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
    ),
);
Badge.displayName = "Badge";

export { badgeVariants };
