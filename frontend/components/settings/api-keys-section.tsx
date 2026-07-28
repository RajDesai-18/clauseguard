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
          <p className="text-destructive-ink text-[0.875rem] font-light">{loadError}</p>
        ) : (
          <p className="text-fg-3 animate-pulse font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
            Loading
          </p>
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
    <section
      id="api-keys"
      className="border-border grid scroll-mt-24 grid-cols-1 gap-6 border-t py-9 md:grid-cols-[190px_1fr] md:gap-12 md:py-11"
    >
      <div>
        <h2 className="text-fg-3 font-mono text-[0.625rem] leading-[1.6] font-medium tracking-[0.2em] uppercase">
          API keys
        </h2>
        <p className="text-fg-4 mt-3 max-w-[34ch] text-[0.8125rem] leading-[1.6] font-light">
          Bring your own keys to analyze without limits.
        </p>
      </div>
      <div className="max-w-[600px]">{children}</div>
    </section>
  );
}

function TrialMeter({ usage }: { usage: AccountUsage }) {
  const remaining = Math.max(0, usage.trial_analyses_limit - usage.trial_analyses_used);

  if (usage.has_openai_key) {
    return (
      <p className="text-fg-2 mb-8 text-[0.875rem] leading-[1.6] font-light">
        Analyses run on your own OpenAI key. The free trial no longer applies.
      </p>
    );
  }
  return (
    <div className="mb-8">
      <p className="text-fg-3 mb-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
        Free trial
      </p>
      <p className="text-foreground text-[0.9375rem] leading-[1.6] font-light">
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
    <div className="border-line-2 mb-7 border-b pb-7 last:mb-0 last:border-b-0 last:pb-0">
      <p className="text-fg-3 mb-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
        {title}
      </p>

      {saved !== null && !editing && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="border-line-2 text-fg-2 min-w-0 flex-1 border-b py-2.5 font-mono text-[0.9375rem] leading-[1.3] tracking-[0.1em]">
            ••••••••{saved.key_hint}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setDone(false);
            }}
            disabled={busy}
            className="border-edge text-fg-2 hover:border-foreground/50 hover:text-foreground shrink-0 rounded-[2px] border px-4 py-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 disabled:opacity-40"
          >
            Replace
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="border-destructive/40 text-destructive-ink hover:bg-destructive/10 shrink-0 rounded-[2px] border px-4 py-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 disabled:opacity-40"
          >
            {busy ? "Removing…" : "Remove"}
          </button>
        </div>
      )}

      {showForm && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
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
            className="border-border focus:border-foreground text-foreground placeholder:text-fg-4 min-w-0 flex-1 border-0 border-b bg-transparent py-2.5 font-mono text-[0.9375rem] leading-[1.3] transition-colors duration-150 outline-none"
          />
          <div className="flex shrink-0 gap-3">
            <button
              type="button"
              onClick={save}
              disabled={busy || value.trim().length < 8}
              className="bg-foreground text-background rounded-[2px] px-5 py-3.5 text-[0.8125rem] leading-none font-medium transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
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
                className="border-edge text-fg-3 hover:border-foreground/50 hover:text-foreground rounded-[2px] border px-4 py-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 disabled:opacity-40"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-destructive-ink mt-3 text-[0.875rem] font-light">{error}</p>}
      {done && !error && (
        <p className="text-fg-3 mt-3 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
          Key verified and saved
        </p>
      )}
      <p className="text-fg-4 mt-3 max-w-[56ch] text-[0.8125rem] leading-[1.6] font-light">
        {note}
      </p>
    </div>
  );
}
