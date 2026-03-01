'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

/** Supported locales with display labels. */
const LOCALES = [
    { code: 'en', label: 'EN', flag: '🇬🇧' },
    { code: 'zh-CN', label: '中文', flag: '🇨🇳' },
] as const;

/**
 * Language switcher dropdown for the header.
 *
 * Currently switches locale via URL parameter. Once next-intl
 * middleware is fully configured, this will use next-intl's
 * routing-based locale switching.
 */
export function LocaleSwitcher() {
    const [isOpen, setIsOpen] = useState(false);
    const [current, setCurrent] = useState('en');

    const handleSelect = (code: string) => {
        setCurrent(code);
        setIsOpen(false);
        // TODO: integrate with next-intl router
        // For now, store preference in localStorage
        if (typeof window !== 'undefined') {
            localStorage.setItem('preferred-locale', code);
        }
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-label="Switch language"
                className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors"
            >
                {LOCALES.find((l) => l.code === current)?.flag}{' '}
                {LOCALES.find((l) => l.code === current)?.label}
            </button>

            {isOpen && (
                <div className="absolute right-0 top-full mt-1 w-32 rounded-lg border border-border bg-background/95 backdrop-blur-xl shadow-lg z-50">
                    {LOCALES.map((locale) => (
                        <button
                            key={locale.code}
                            onClick={() => handleSelect(locale.code)}
                            className={cn(
                                'flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-white/5',
                                current === locale.code && 'text-primary-500 font-medium',
                            )}
                        >
                            <span>{locale.flag}</span>
                            <span>{locale.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
