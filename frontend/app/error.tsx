"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ErrorLayout,
  errorPrimaryClass,
  errorSecondaryClass,
} from "@/components/system/error-layout";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Route-level error boundary. Renders inside the root layout, so fonts
 * and theme tokens are preserved.
 *
 * `reset` re-attempts rendering the segment that threw. It's the primary
 * CTA because "Try again" beats "Reload": it doesn't discard the session,
 * scroll position, or unrelated client cache.
 */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // In production this is where we'd ship to Sentry, Datadog, etc.
    // For now, console is fine: server-side errors are already in the
    // Next.js dev overlay or the production server logs.
    console.error("Route error:", error);
  }, [error]);

  return (
    <ErrorLayout
      eyebrow="No. 500, filing error"
      heading="Something went sideways."
      body="We hit a problem on our end. The page should recover if you try again."
      reference={error.digest}
      actions={
        <>
          <button type="button" onClick={() => reset()} className={errorPrimaryClass}>
            Try again
          </button>
          <Link href="/" className={errorSecondaryClass}>
            Return home
          </Link>
        </>
      }
    />
  );
}
