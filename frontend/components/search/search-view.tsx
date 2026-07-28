"use client";

import Link from "next/link";
import { useState } from "react";
import { ErrorState } from "@/components/system/error-state";
import { ApiError, UnauthorizedError, searchClausesClient } from "@/lib/api/api-client";
import type {
  ClauseRiskLevel,
  SearchContractGroup,
  SearchHit,
  SearchResponse,
} from "@/lib/api/api-client";

const EXAMPLES = [
  "unlimited liability",
  "auto-renewal",
  "termination for convenience",
  "who owns the IP",
];

const MIN_QUERY_LENGTH = 2;

type SearchErr = { message: string; requestId?: string };

export function SearchView() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SearchErr | null>(null);

  const runSearch = async (raw: string) => {
    const q = raw.trim();
    if (q.length < MIN_QUERY_LENGTH) return;

    setLoading(true);
    setError(null);
    setSubmitted(q);

    try {
      const res = await searchClausesClient(q);
      setResults(res);
    } catch (err) {
      setResults(null);
      if (err instanceof UnauthorizedError) {
        setError({ message: "Your session has expired. Refresh the page to sign in again." });
      } else if (err instanceof ApiError) {
        setError({ message: err.message, requestId: err.requestId });
      } else {
        setError({ message: "Search failed. Please try again." });
      }
    } finally {
      setLoading(false);
    }
  };

  const pickExample = (example: string) => {
    setQuery(example);
    void runSearch(example);
  };

  return (
    <div>
      <header>
        <h1 className="font-display text-[1.875rem] leading-tight font-medium tracking-[-0.03em] md:text-[2.375rem] md:leading-[1.08]">
          Search across every contract
        </h1>
        <p className="text-fg-2 mt-3.5 max-w-[640px] text-[0.9375rem] leading-[1.65] font-light md:text-[1rem]">
          Ask in plain English. ClauseGuard matches the meaning of your query against every analyzed
          clause in your dossier, not just the keywords.
        </p>
      </header>

      <div className="border-edge bg-field focus-within:border-foreground/60 mt-8 flex items-stretch rounded-[2px] border transition-colors duration-150">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void runSearch(query);
          }}
          placeholder="Search clauses by meaning…"
          aria-label="Search contracts"
          autoFocus
          className="text-foreground placeholder:text-fg-4 h-[56px] min-w-0 flex-1 bg-transparent px-5 text-[1rem] outline-none md:h-[62px] md:px-[22px] md:text-[1.125rem]"
        />
        <button
          type="button"
          onClick={() => void runSearch(query)}
          disabled={query.trim().length < MIN_QUERY_LENGTH || loading}
          className="bg-foreground text-background m-1.5 shrink-0 rounded-[2px] px-5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.14em] uppercase transition-opacity duration-150 hover:opacity-90 disabled:opacity-40 md:px-6 md:text-[0.8125rem]"
        >
          Search
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => pickExample(example)}
            className="border-border text-fg-2 hover:border-edge hover:bg-hi hover:text-foreground rounded-[2px] border px-3.5 py-2.5 text-[0.8125rem] leading-none font-light transition-colors duration-150"
          >
            {example}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {loading ? (
          <SearchSkeleton />
        ) : error ? (
          <ErrorState
            title="Search failed"
            message={error.message}
            requestId={error.requestId}
            action={
              submitted ? (
                <button
                  type="button"
                  onClick={() => void runSearch(submitted)}
                  className="border-edge text-fg-2 hover:border-foreground/50 hover:text-foreground inline-flex items-center rounded-[2px] border px-5 py-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150"
                >
                  Try again
                </button>
              ) : undefined
            }
          />
        ) : submitted === null ? null : results && results.total_hits === 0 ? (
          <NoResults query={submitted} />
        ) : results ? (
          <Results results={results} />
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

function Results({ results }: { results: SearchResponse }) {
  // Normalize relevance bars to the strongest hit across the whole response,
  // so the best match reads as full and the weaker tail reads as shorter.
  const maxSimilarity = results.groups.reduce((m, g) => Math.max(m, g.top_similarity), 0) || 1;

  return (
    <div>
      <div className="mb-6 flex items-center gap-5">
        <p className="text-fg-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] whitespace-nowrap uppercase">
          {results.total_hits} {plural(results.total_hits, "match", "matches")} in{" "}
          {results.groups.length} {plural(results.groups.length, "contract", "contracts")}
        </p>
        <span aria-hidden className="bg-border h-px flex-1" />
        <p className="text-fg-4 hidden font-mono text-[0.625rem] leading-none tracking-[0.14em] whitespace-nowrap uppercase sm:block">
          Ranked by meaning
        </p>
      </div>

      <div className="flex flex-col gap-9">
        {results.groups.map((group) => (
          <Group key={group.contract_id} group={group} maxSimilarity={maxSimilarity} />
        ))}
      </div>
    </div>
  );
}

function Group({ group, maxSimilarity }: { group: SearchContractGroup; maxSimilarity: number }) {
  return (
    <section aria-label={group.file_name}>
      <header className="border-border flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b pb-3.5">
        <span
          aria-hidden
          className="border-fg-4 flex h-4 w-3 flex-none items-end justify-center border pb-0.5"
        >
          <span className="bg-fg-4 block h-px w-1" />
        </span>
        <Link
          href={`/contract/${group.contract_id}`}
          className="text-foreground text-[0.9375rem] leading-none font-medium hover:underline"
        >
          {group.file_name}
        </Link>
        <span className="text-fg-4 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
          {group.contract_type ? `${group.contract_type} · ` : ""}
          {group.hits.length} {plural(group.hits.length, "match", "matches")}
        </span>
      </header>

      <div>
        {group.hits.map((hit) => (
          <HitRow
            key={hit.clause_id}
            hit={hit}
            contractId={group.contract_id}
            maxSimilarity={maxSimilarity}
          />
        ))}
      </div>
    </section>
  );
}

const HIT_PILL: Record<ClauseRiskLevel, { cls: string; label: string }> = {
  green: { cls: "bg-risk-low text-risk-low-foreground", label: "Low" },
  yellow: { cls: "bg-risk-med text-risk-med-foreground", label: "Medium" },
  red: { cls: "bg-risk-high text-risk-high-foreground", label: "High" },
};

function HitRow({
  hit,
  contractId,
  maxSimilarity,
}: {
  hit: SearchHit;
  contractId: string;
  maxSimilarity: number;
}) {
  const pill = HIT_PILL[hit.risk_level];
  const pct = Math.max(8, Math.min(100, (hit.similarity / maxSimilarity) * 100));

  return (
    <Link
      href={`/contract/${contractId}`}
      className="border-line-2 hover:bg-hi grid grid-cols-1 gap-4 border-b px-1 py-5 transition-colors duration-150 md:grid-cols-[1fr_172px] md:gap-7"
    >
      <div className="min-w-0">
        <p className="text-fg-4 mb-2.5 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
          {formatClauseType(hit.clause_type)}
        </p>
        <p className="text-fg-2 text-[0.9375rem] leading-[1.75] font-light">
          {snippetOf(hit.original_text)}
        </p>
      </div>

      <div className="flex flex-row-reverse items-center justify-end gap-3 md:flex-col md:items-end md:gap-3">
        <span
          className={`${pill.cls} px-2 py-[5px] font-mono text-[0.5625rem] leading-none font-medium tracking-[0.14em] uppercase`}
        >
          {pill.label}
        </span>
        <span
          className="flex items-center gap-2.5"
          title={`Relevance ${hit.similarity.toFixed(2)}`}
        >
          <span aria-hidden className="bg-border relative block h-0.5 w-16">
            <span className="bg-fg-2 absolute inset-y-0 left-0" style={{ width: `${pct}%` }} />
          </span>
          <span className="text-fg-3 font-mono text-[0.625rem] leading-none">
            {hit.similarity.toFixed(2)}
          </span>
        </span>
      </div>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Empty / loading states
// ---------------------------------------------------------------------------

function NoResults({ query }: { query: string }) {
  return (
    <div className="border-border flex flex-col items-center rounded-[2px] border border-dashed px-6 py-16 text-center">
      <p className="text-fg-3 mb-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
        No matches
      </p>
      <h2 className="font-display mb-3 text-[1.5rem] leading-tight font-medium">
        Nothing turned up for &ldquo;{query}&rdquo;
      </h2>
      <p className="text-fg-2 max-w-[46ch] text-[0.9375rem] leading-[1.65] font-light">
        Try broader wording or a concept rather than exact contract language. Search matches
        meaning, so a plain-English phrase often works better than a quote.
      </p>
    </div>
  );
}

function SearchSkeleton() {
  return (
    <div aria-hidden>
      <p className="text-fg-3 mb-5 animate-pulse font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
        Searching…
      </p>
      <div className="flex flex-col gap-px">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-hi h-20 animate-pulse rounded-[2px]" />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

function formatClauseType(snake: string): string {
  return snake
    .split("_")
    .map((w) => (w.length === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function firstSentence(text: string, max = 200): string {
  const clean = text.trim().replace(/\s+/g, " ");
  const match = clean.match(/^[^.!?]+[.!?]/);
  const sentence = match ? match[0].trim() : clean;
  return sentence.length > max ? sentence.slice(0, max).trimEnd() + "\u2026" : sentence;
}

function snippetOf(text: string, max = 180): string {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > max ? clean.slice(0, max).trimEnd() + "\u2026" : clean;
}
