import { cva, type VariantProps } from "class-variance-authority";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { forwardRef, type ButtonHTMLAttributes } from "react";

/** Tailwind class merging utility. */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// ==================== Button ====================

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
    {
        variants: {
            variant: {
                primary: "bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/25",
                secondary: "bg-muted text-foreground hover:bg-muted/80 border border-border",
                outline: "border border-border bg-transparent hover:bg-muted text-foreground",
                ghost: "text-foreground hover:bg-muted",
                danger: "bg-red-500 text-white hover:bg-red-600",
                gradient: "bg-gradient-to-r from-primary to-purple-500 text-white hover:opacity-90 shadow-lg",
            },
            size: {
                sm: "h-8 px-3 text-sm",
                md: "h-10 px-5 text-sm",
                lg: "h-12 px-8 text-base",
                icon: "h-10 w-10",
            },
        },
        defaultVariants: {
            variant: "primary",
            size: "md",
        },
    },
);

export interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    /** Show a loading spinner instead of children. */
    isLoading?: boolean;
}

/** Primary button component with multiple variants. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
        return (
            <button
                ref={ref}
                className={cn(buttonVariants({ variant, size }), className)}
                disabled={disabled || isLoading}
                {...props}
            >
                {isLoading ? (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                        <path d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" fill="currentColor" className="opacity-75" />
                    </svg>
                ) : null}
                {children}
            </button>
        );
    },
);
Button.displayName = "Button";

export { buttonVariants };
