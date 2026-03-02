/**
 * @module ui
 * @description Barrel export for all reusable UI components.
 *
 * Usage: import { Button, Card, Badge } from '@/components/ui';
 */

export { Button, buttonVariants, cn } from "./button";
export type { ButtonProps } from "./button";

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./card";
export type { CardProps } from "./card";

export { Badge, badgeVariants } from "./badge";
export type { BadgeProps } from "./badge";

export { Skeleton, SkeletonCard, SkeletonStat } from "./skeleton";

export { ProgressBar } from "./progress-bar";
export type { ProgressBarProps } from "./progress-bar";

export { StatCard } from "./stat-card";
export type { StatCardProps } from "./stat-card";

export { LocaleSwitcher } from './locale-switcher';
