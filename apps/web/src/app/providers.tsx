'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { RainbowKitProvider, darkTheme, lightTheme } from '@rainbow-me/rainbowkit';
import { ThemeProvider } from 'next-themes';
import { useState, type ReactNode } from 'react';
import { wagmiConfig } from '@/lib/wagmi';
import '@rainbow-me/rainbowkit/styles.css';

/**
 * Root providers wrapping the entire application.
 * Includes: Theme (dark/light), Wagmi (Web3), RainbowKit (wallet UI), TanStack Query (data fetching).
 */
export function Providers({ children }: { children: ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000, // 1 minute
                        gcTime: 5 * 60 * 1000, // 5 minutes
                        retry: 2,
                    },
                },
            }),
    );

    return (
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
            <WagmiProvider config={wagmiConfig}>
                <QueryClientProvider client={queryClient}>
                    <RainbowKitProvider
                        theme={{
                            lightMode: lightTheme({
                                accentColor: '#10b981',
                                accentColorForeground: 'white',
                                borderRadius: 'medium',
                                fontStack: 'system',
                            }),
                            darkMode: darkTheme({
                                accentColor: '#10b981',
                                accentColorForeground: 'white',
                                borderRadius: 'medium',
                                fontStack: 'system',
                            }),
                        }}
                        locale="en-US"
                    >
                        {children}
                    </RainbowKitProvider>
                </QueryClientProvider>
            </WagmiProvider>
        </ThemeProvider>
    );
}
