import Link from 'next/link';
import { Heart, Github, Twitter, MessageCircle } from 'lucide-react';

/** Footer link groups. */
const FOOTER_LINKS = {
    Platform: [
        { href: '/explore', label: 'Explore Campaigns' },
        { href: '/campaign/create', label: 'Start a Campaign' },
        { href: '/governance', label: 'Governance' },
        { href: '/analytics', label: 'Analytics' },
    ],
    Resources: [
        { href: '/about', label: 'About Us' },
        { href: 'https://docs.hopedao.org', label: 'Documentation', external: true },
        { href: 'https://github.com/HopeDAO', label: 'GitHub', external: true },
        { href: '/faq', label: 'FAQ' },
    ],
    Community: [
        { href: 'https://discord.gg/hopedao', label: 'Discord', external: true },
        { href: 'https://twitter.com/HopeDAO', label: 'Twitter', external: true },
        { href: 'https://forum.hopedao.org', label: 'Forum', external: true },
    ],
};

/**
 * Application footer with navigation links, social icons, and branding.
 */
export function Footer() {
    return (
        <footer aria-label="Site footer" className="border-t border-white/10 bg-gradient-to-b from-transparent to-black/5 dark:to-black/20">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
                    {/* Brand Column */}
                    <div className="col-span-2 md:col-span-1">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-600">
                                <Heart className="h-4 w-4 text-white" fill="white" />
                            </div>
                            <span className="font-heading text-lg font-bold">
                                Hope<span className="text-primary-500">DAO</span>
                            </span>
                        </Link>
                        <p className="mt-3 text-sm text-muted-foreground">
                            A transparent, community-driven crowdfunding platform where every donation is
                            traceable and every decision is made by the community.
                        </p>
                        <div className="mt-4 flex gap-3">
                            <a
                                href="https://github.com/HopeDAO"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <Github className="h-5 w-5" />
                            </a>
                            <a
                                href="https://twitter.com/HopeDAO"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <Twitter className="h-5 w-5" />
                            </a>
                            <a
                                href="https://discord.gg/hopedao"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <MessageCircle className="h-5 w-5" />
                            </a>
                        </div>
                    </div>

                    {/* Link Columns */}
                    {Object.entries(FOOTER_LINKS).map(([title, links]) => (
                        <div key={title}>
                            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                                {title}
                            </h3>
                            <ul className="mt-3 space-y-2">
                                {links.map((link) => (
                                    <li key={link.href}>
                                        {'external' in link && link.external ? (
                                            <a
                                                href={link.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm text-muted-foreground transition-colors hover:text-primary-500"
                                            >
                                                {link.label}
                                            </a>
                                        ) : (
                                            <Link
                                                href={link.href}
                                                className="text-sm text-muted-foreground transition-colors hover:text-primary-500"
                                            >
                                                {link.label}
                                            </Link>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom bar */}
                <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
                    <p className="text-xs text-muted-foreground">
                        &copy; {new Date().getFullYear()} HopeDAO. Built with ❤️ for humanity.
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Deployed on{' '}
                        <a
                            href="https://base.org"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary-500 hover:underline"
                        >
                            Base L2
                        </a>
                    </p>
                </div>
            </div>
        </footer>
    );
}
