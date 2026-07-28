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

  const line =
    "text-fg-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase";

  if (usage.has_openai_key) {
    return <p className={line}>Running on your own OpenAI key</p>;
  }

  return (
    <p className={line}>
      <span>
        {usage.trial_analyses_used} of {usage.trial_analyses_limit} free analyses used
      </span>
      <span aria-hidden className="text-fg-4">
        ·
      </span>
      <Link
        href="/settings#api-keys"
        className="text-foreground border-edge hover:border-foreground border-b pb-0.5 transition-colors duration-150"
      >
        Add your API key
      </Link>
    </p>
  );
}
