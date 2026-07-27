"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAccountUsageClient, type AccountUsage } from "@/lib/api/api-client";

/**
 * One-line trial status under the Upload header.
 *
 * Renders nothing while loading or on fetch failure: the meter is
 * advisory, and the server-side gate is the real enforcement, so a
 * broken meter should never block or alarm anyone.
 */
export function TrialMeter() {
  const [usage, setUsage] = useState<AccountUsage | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await getAccountUsageClient();
        if (!cancelled) setUsage(next);
      } catch {
        // Advisory only; stay silent on failure.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (usage === null) return null;

  if (usage.has_openai_key) {
    return (
      <p className="text-caption text-muted-foreground font-mono uppercase">
        Running on your own OpenAI key
      </p>
    );
  }

  const remaining = Math.max(0, usage.trial_analyses_limit - usage.trial_analyses_used);
  return (
    <p className="text-caption text-muted-foreground font-mono uppercase">
      {usage.trial_analyses_used} of {usage.trial_analyses_limit} free analyses used
      {remaining === 0 && (
        <>
          {" "}
          &middot;{" "}
          <Link href="/settings#api-keys" className="text-foreground underline underline-offset-4">
            Add your API key
          </Link>
        </>
      )}
    </p>
  );
}
