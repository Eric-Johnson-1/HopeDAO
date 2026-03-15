'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useState, useEffect, useSyncExternalStore } from 'react';
import { Menu, X, Heart, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

/** SSR-safe client-mount detector using useSyncExternalStore. */
const emptySubscribe = () => () => {};
const useIsMounted = () => useSyncExternalStore(emptySubscribe, () => true, () => false);

/** Navigation links for the header. */
const NAV_LINKS = [
    { href: '/', label: 'Home' },
    { href: '/explore', label: 'Explore' },
    { href: '/governance', label: 'Governance' },
    { href: '/verify', label: 'Verify' },
    { href: '/analytics', label: 'Analytics' },
    { href: '/about', label: 'About' },
] as const;

/**
 * Application header with navigation, wallet connect, and theme toggle.
 * Features a sticky glassmorphism design with mobile hamburger menu.
 */
export function Header() {
    const pathname = usePathname();
    const { resolvedTheme, setTheme } = useTheme();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const mounted = useIsMounted();

    // Close mobile menu on Escape key press
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isMobileMenuOpen) {
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isMobileMenuOpen]);

    return (
        <header className="sticky top-0 z-50 w-full border-b border-white/10 glass">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 shadow-md">
                        <Heart className="h-5 w-5 text-white" fill="white" />
                    </div>
                    <span className="font-heading text-xl font-bold tracking-tight">
                        Hope<span className="text-primary-500">DAO</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
                    {NAV_LINKS.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                                pathname === link.href
                                    ? 'bg-primary-500/10 text-primary-500'
                                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
                            )}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                {/* Right Side: Theme Toggle + Wallet + Create */}
                <div className="flex items-center gap-3">
                    {/* Theme Toggle */}
                    <button
                        onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
                        aria-label="Toggle theme"
                    >
                        {mounted ? (
                            resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
                        ) : (
                            <span className="h-4 w-4 block" /> // placeholder during SSR
                        )}
                    </button>

                    {/* Connect Wallet */}
                    <div className="hidden sm:block">
                        <ConnectButton
                            showBalance={false}
                            chainStatus="icon"
                            accountStatus="avatar"
                        />
                    </div>

                    {/* Create Campaign CTA */}
                    <Link
                        href="/campaign/create"
                        className="hidden rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all hover:from-primary-600 hover:to-primary-700 hover:shadow-lg lg:block"
                    >
                        Create Campaign
                    </Link>

                    {/* Mobile Menu Toggle */}
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="rounded-lg p-2 text-muted-foreground md:hidden"
                        aria-label="Toggle menu"
                        aria-expanded={isMobileMenuOpen}
                    >
                        {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
            {isMobileMenuOpen && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-white/10 bg-background/95 backdrop-blur-xl md:hidden overflow-hidden">
                    <nav aria-label="Mobile navigation" className="flex flex-col gap-1 p-4">
                        {NAV_LINKS.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={cn(
                                    'rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                                    pathname === link.href
                                        ? 'bg-primary-500/10 text-primary-500'
                                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
                                )}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <div className="mt-2 flex flex-col gap-2">
                            <ConnectButton />
                            <Link
                                href="/campaign/create"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-3 text-center text-sm font-semibold text-white"
                            >
                                Create Campaign
                            </Link>
                        </div>
                    </nav>
                </motion.div>
            )}
            </AnimatePresence>
        </header>
    );
}
