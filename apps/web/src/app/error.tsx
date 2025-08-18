"use client";

/**
 * Global error boundary for the HopeDAO application.
 * Catches uncaught React errors and displays a friendly fallback UI.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="text-6xl mb-4">⚠️</div>
      <h2 className="font-heading text-2xl font-bold mb-2">Something went wrong</h2>
      <p className="text-muted-foreground max-w-md mb-6">
        An unexpected error occurred. Our team has been notified and is working on a fix.
      </p>
      {error?.digest && (
        <p className="text-xs text-muted-foreground mb-4">
          Error ID: <code className="bg-white/5 px-2 py-0.5 rounded">{error.digest}</code>
        </p>
      )}
      <button
        onClick={reset}
        className="rounded-xl bg-primary-500 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-primary-500/90"
      >
        Try again
      </button>
    </div>
  );
}
