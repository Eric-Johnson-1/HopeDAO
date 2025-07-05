import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "./button";

// ==================== Card ====================

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    /** Apply glassmorphism style. */
    glass?: boolean;
    /** Hover glow effect. */
    glow?: boolean;
}

/** Card container with glassmorphism and optional glow. */
export const Card = forwardRef<HTMLDivElement, CardProps>(
    ({ className, glass = true, glow = false, ...props }, ref) => (
        <div
            ref={ref}
            className={cn(
                "rounded-2xl p-6 transition-all duration-300",
                glass && "card-glass",
                glow && "hover:shadow-lg hover:shadow-primary/10",
                className,
            )}
            {...props}
        />
    ),
);
Card.displayName = "Card";

/** Card header section. */
export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className, ...props }, ref) => (
        <div ref={ref} className={cn("mb-4", className)} {...props} />
    ),
);
CardHeader.displayName = "CardHeader";

/** Card title text. */
export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
    ({ className, ...props }, ref) => (
        <h3 ref={ref} className={cn("text-lg font-semibold", className)} {...props} />
    ),
);
CardTitle.displayName = "CardTitle";

/** Card description text. */
export const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
    ({ className, ...props }, ref) => (
        <p ref={ref} className={cn("text-sm text-foreground/60", className)} {...props} />
    ),
);
CardDescription.displayName = "CardDescription";

/** Card content area. */
export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className, ...props }, ref) => (
        <div ref={ref} className={cn("", className)} {...props} />
    ),
);
CardContent.displayName = "CardContent";

/** Card footer section with actions. */
export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className, ...props }, ref) => (
        <div ref={ref} className={cn("mt-4 flex items-center gap-2", className)} {...props} />
    ),
);
CardFooter.displayName = "CardFooter";
