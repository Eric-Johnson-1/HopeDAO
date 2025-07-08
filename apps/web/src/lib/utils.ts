import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility function to merge Tailwind CSS classes safely.
 * Combines clsx for conditional classes with tailwind-merge for deduplication.
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/**
 * Truncate an Ethereum address for display.
 * @example truncateAddress("0x1234...abcd") => "0x1234...abcd"
 */
export function truncateAddress(address: string, startChars = 6, endChars = 4): string {
    if (!address) return '';
    if (address.length <= startChars + endChars) return address;
    return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Format a token amount with proper decimals.
 */
export function formatTokenAmount(
    amount: bigint,
    decimals: number = 18,
    displayDecimals: number = 2,
): string {
    const divisor = 10n ** BigInt(decimals);
    const integerPart = amount / divisor;
    const fractionalPart = amount % divisor;

    const fractionalStr = fractionalPart.toString().padStart(decimals, '0').slice(0, displayDecimals);

    return `${integerPart.toLocaleString()}.${fractionalStr}`;
}

/**
 * Format USD amount with commas and dollar sign.
 */
export function formatUSD(amount: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

/**
 * Format a percentage with specified decimal places.
 */
export function formatPercent(value: number, decimals: number = 1): string {
    return `${value.toFixed(decimals)}%`;
}

/**
 * Calculate time remaining until a deadline.
 */
export function getTimeRemaining(deadline: number): {
    days: number;
    hours: number;
    minutes: number;
    isExpired: boolean;
} {
    const now = Math.floor(Date.now() / 1000);
    const remaining = deadline - now;

    if (remaining <= 0) {
        return { days: 0, hours: 0, minutes: 0, isExpired: true };
    }

    return {
        days: Math.floor(remaining / 86400),
        hours: Math.floor((remaining % 86400) / 3600),
        minutes: Math.floor((remaining % 3600) / 60),
        isExpired: false,
    };
}

/**
 * Generate an IPFS gateway URL from a CID.
 */
export function ipfsToHttp(uri: string): string {
    if (!uri) return '';
    if (uri.startsWith('http')) return uri;
    if (uri.startsWith('ipfs://')) {
        return `https://gateway.pinata.cloud/ipfs/${uri.slice(7)}`;
    }
    return `https://gateway.pinata.cloud/ipfs/${uri}`;
}
