"use client";

import { useEffect } from "react";
import Link from "next/link";
import { logClientError } from "@/lib/client-logger";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!error) return;
    logClientError(error.message || "Unhandled root layout error", {
      stack: error.stack || (error.digest ? `Digest: ${error.digest}` : undefined),
      component: "NextGlobalErrorBoundary",
      severity: "Critical",
    });
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4 text-zinc-50">
        <div className="w-full max-w-md space-y-5 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
          <p className="text-sm text-zinc-400">
            An unexpected application error occurred and has been reported to our technical team.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-md bg-white px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-zinc-200 cursor-pointer"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-md border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-zinc-900"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
