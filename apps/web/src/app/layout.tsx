import type { Metadata, Viewport } from 'next';
import { Inter, Outfit } from 'next/font/google';
import { Providers } from './providers';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import './globals.css';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-sans',
    display: 'swap',
});

const outfit = Outfit({
    subsets: ['latin'],
    variable: '--font-heading',
    display: 'swap',
});

export const viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    viewportFit: 'cover',
};

export const metadata: Metadata = {
    title: {
        default: 'HopeDAO — Decentralized Mutual Aid Crowdfunding',
        template: '%s | HopeDAO',
    },
    description:
        'A transparent, trustworthy, and efficient Web3 mutual aid crowdfunding platform powered by DAO governance. Every donation is traceable on-chain, every decision is community-driven.',
    keywords: [
        'crowdfunding',
        'DAO',
        'Web3',
        'blockchain',
        'charity',
        'mutual aid',
        'transparent',
        'decentralized',
        'governance',
        'Ethereum',
        'Base',
    ],
    authors: [{ name: 'HopeDAO Team' }],
    manifest: '/manifest.json',
    appleWebApp: {
        capable: true,
        statusBarStyle: 'black-translucent',
        title: 'HopeDAO',
    },
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: 'https://hopedao.org',
        title: 'HopeDAO — Decentralized Mutual Aid Crowdfunding',
        description: 'Transparent, trustworthy Web3 crowdfunding powered by DAO governance.',
        siteName: 'HopeDAO',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'HopeDAO — Decentralized Mutual Aid Crowdfunding',
        description: 'Transparent, trustworthy Web3 crowdfunding powered by DAO governance.',
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${inter.variable} ${outfit.variable} font-sans antialiased`}>
                <Providers>
                    {/* Skip-to-content link for keyboard/screen reader users */}
                    <a
                        href="#main-content"
                        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary-500 focus:px-4 focus:py-2 focus:text-white focus:shadow-lg"
                    >
                        Skip to content
                    </a>
                    <div className="flex min-h-screen flex-col">
                        <Header />
                        <main id="main-content" className="flex-1" role="main">{children}</main>
                        <Footer />
                    </div>
                </Providers>
            </body>
        </html>
    );
}
