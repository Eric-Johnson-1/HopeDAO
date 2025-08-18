import Link from "next/link";

/**
 * 404 Not Found page with friendly UI and navigation links.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="text-8xl font-bold text-primary-500/20 mb-4">404</div>
      <h2 className="font-heading text-2xl font-bold mb-2">Page Not Found</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="rounded-xl bg-primary-500 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-primary-500/90"
        >
          Go Home
        </Link>
        <Link
          href="/explore"
          className="rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium transition-all hover:bg-white/10"
        >
          Explore Campaigns
        </Link>
      </div>
    </div>
  );
}
