import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
    reactStrictMode: true,
    output: 'standalone',
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'gateway.pinata.cloud',
            },
            {
                protocol: 'https',
                hostname: 'ipfs.io',
            },
        ],
    },

    // ==================== Turbopack (dev) ====================
    turbopack: {
        resolveAlias: {
            // Mirror webpack resolve.fallback — stub Node-only modules for browser
            fs: { browser: '' },
            net: { browser: '' },
            tls: { browser: '' },
            // Stub optional peer deps used by wagmi / viem connectors
            'pino-pretty': { browser: '' },
            lokijs: { browser: '' },
            encoding: { browser: '' },
        },
    },

    // ==================== Webpack (production build) ====================
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    webpack: (config: any) => {
        config.resolve.fallback = { fs: false, net: false, tls: false };
        config.externals = [...(config.externals || []), 'pino-pretty', 'lokijs', 'encoding'];
        return config;
    },
};

const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

export default withNextIntl(nextConfig);

