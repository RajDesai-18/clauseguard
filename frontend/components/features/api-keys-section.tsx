"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  type AccountUsage,
  type ApiKeyInfo,
  type ApiKeyProvider,
  deleteApiKeyClient,
  getAccountUsageClient,
  listApiKeysClient,
  saveApiKeyClient,
} from "@/lib/api/api-client";

/**
 * BYOK key management: the trial meter plus one card per provider.
 *
 * OpenAI is the required key (it powers both analysis and embeddings);
 * Gemini is an optional fallback. Keys are write-only from the UI's
 * perspective: after saving, only the provider and a 4-character hint
 * ever come back from the API.
 */
export function ApiKeysSection() {
  const [usage, setUsage] = useState<AccountUsage | null>(null);
  const [keys, setKeys] = useState<ApiKeyInfo[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [nextUsage, nextKeys] = await Promise.all([
        getAccountUsageClient(),
        listApiKeysClient(),
      ]);
      setUsage(nextUsage);
      setKeys(nextKeys);
      setLoadError(null);
    } catch {
      setLoadError("Couldn't load your API key settings.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [nextUsage, nextKeys] = await Promise.all([
          getAccountUsageClient(),
          listApiKeysClient(),
        ]);
        if (cancelled) return;
        setUsage(nextUsage);
        setKeys(nextKeys);
        setLoadError(null);
      } catch {
        if (!cancelled) setLoadError("Couldn't load your API key settings.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const keyFor = (provider: ApiKeyProvider) => keys?.find((k) => k.provider === provider) ?? null;

  return (
    <SectionShell>
      {usage === null || keys === null ? (
        loadError ? (
          <p className="text-destructive text-body-sm">{loadError}</p>
        ) : (
          <p className="text-body-sm text-muted-foreground animate-pulse">Loading…</p>
        )
      ) : (
        <>
          <TrialMeter usage={usage} />
          <ProviderKeyCard
            provider="openai"
            title="OpenAI"
            note="Required for analysis and embeddings. With your key saved, analyses run on your account with no limits from us."
            saved={keyFor("openai")}
            onChanged={refresh}
          />
          <ProviderKeyCard
            provider="gemini"
            title="Gemini"
            note="Optional. Used as automatic fallback if OpenAI is unavailable during a run."
            saved={keyFor("gemini")}
            onChanged={refresh}
          />
        </>
      )}
    </SectionShell>
  );
}

function SectionShell({ children }: { children: React.ReactNode }) {
  return (
    <section id="api-keys" className="border-border/40 scroll-mt-24 border-t pt-8">
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <div>
          <p className="text-caption text-muted-foreground font-mono uppercase">Analysis</p>
          <h3 className="font-display text-foreground mt-2 text-[17px] font-medium tracking-[-0.01em]">
            API keys
          </h3>
          <p className="text-body-sm text-muted-foreground mt-1.5 max-w-[34ch] leading-relaxed">
            Bring your own keys to analyze without limits.
          </p>
        </div>
        <div className="max-w-110 space-y-6">{children}</div>
      </div>
    </section>
  );
}

function TrialMeter({ usage }: { usage: AccountUsage }) {
  const remaining = Math.max(0, usage.trial_analyses_limit - usage.trial_analyses_used);

  if (usage.has_openai_key) {
    return (
      <p className="text-body-sm text-muted-foreground">
        Analyses run on your own OpenAI key. The free trial no longer applies.
      </p>
    );
  }
  return (
    <div className="space-y-1.5">
      <p className="text-caption text-muted-foreground font-mono uppercase">Free trial</p>
      <p className="text-body-sm text-foreground/85">
        {usage.trial_analyses_used} of {usage.trial_analyses_limit} free analyses used
        {remaining === 0 ? ". Add your OpenAI key below to continue." : "."}
      </p>
    </div>
  );
}

function ProviderKeyCard({
  provider,
  title,
  note,
  saved,
  onChanged,
}: {
  provider: ApiKeyProvider;
  title: string;
  note: string;
  saved: ApiKeyInfo | null;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const showForm = saved === null || editing;

  const save = async () => {
    if (value.trim().length < 8) return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await saveApiKeyClient(provider, value.trim());
      setValue("");
      setEditing(false);
      setDone(true);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the key. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await deleteApiKeyClient(provider);
      onChanged();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn't remove the key. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <p className="text-caption text-muted-foreground font-mono uppercase">{title}</p>

      {saved !== null && !editing && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-body-sm text-foreground/85 min-w-0 flex-1 font-mono">
            ••••••••{saved.key_hint}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setDone(false);
            }}
            disabled={busy}
            className="border-border text-foreground hover:border-foreground font-display rounded-sm border px-4 py-2 text-[13px] font-medium transition-colors duration-150 active:scale-[0.99] disabled:opacity-40"
          >
            Replace
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="border-border text-destructive hover:border-destructive font-display rounded-sm border px-4 py-2 text-[13px] font-medium transition-colors duration-150 active:scale-[0.99] disabled:opacity-40"
          >
            {busy ? "Removing…" : "Remove"}
          </button>
        </div>
      )}

      {showForm && (
        <div className="flex flex-wrap gap-2">
          <input
            type="password"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
              setDone(false);
            }}
            placeholder={provider === "openai" ? "sk-…" : "Your Gemini API key"}
            autoComplete="off"
            className="border-border bg-card text-foreground focus-visible:border-foreground focus-visible:ring-foreground/30 min-w-0 flex-1 rounded-sm border px-3 py-2 text-[14px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={save}
            disabled={busy || value.trim().length < 8}
            className="border-foreground bg-foreground text-background hover:bg-foreground/90 font-display rounded-sm border px-4 py-2 text-[13px] font-medium transition-colors duration-150 active:scale-[0.99] disabled:opacity-40"
          >
            {busy ? "Verifying…" : "Save"}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setValue("");
                setError(null);
              }}
              disabled={busy}
              className="border-border text-muted-foreground hover:border-foreground font-display rounded-sm border px-4 py-2 text-[13px] font-medium transition-colors duration-150 active:scale-[0.99] disabled:opacity-40"
            >
              Cancel
            </button>
          )}
        </div>
      )}

      {error && <p className="text-destructive text-body-sm">{error}</p>}
      {done && !error && (
        <p className="text-muted-foreground text-body-sm">Key verified and saved.</p>
      )}
      <p className="text-caption text-muted-foreground/70 leading-relaxed normal-case">{note}</p>
    </div>
  );
}
