"use client";

import { useState } from "react";
import { ClauseCard, formatClauseType, normalizeContractText } from "./clause-card";
import type { ClauseDetail } from "@/lib/api/api-client";

const STANDARD_PREVIEW = 6;

/**
 * Splits the analysis into flagged clauses (full annotated cards) and
 * standard clauses (a compact expandable list). The old build rendered
 * every clause as a full card, which buried the two that matter under
 * twenty that don't.
 *
 * Dedupes by trimmed text: the Bonterms parser picks up the publisher
 * disclaimer at two positions. Sorts by document position.
 */
export function ClauseList({ clauses }: { clauses: ClauseDetail[] }) {
  const [showAllStandard, setShowAllStandard] = useState(false);

  const seen = new Set<string>();
  const unique = clauses.filter((c) => {
    const key = c.original_text.trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const sorted = [...unique].sort((a, b) => a.position - b.position);

  const flagged = sorted.filter((c) => c.risk_level === "red" || c.risk_level === "yellow");
  const standard = sorted.filter((c) => c.risk_level !== "red" && c.risk_level !== "yellow");

  if (sorted.length === 0) {
    return (
      <div className="border-border rounded-[2px] border border-dashed px-6 py-8">
        <p className="text-fg-3 mb-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
          No clauses
        </p>
        <p className="text-foreground max-w-[640px] text-[0.9375rem] leading-[1.65] font-light">
          We didn&rsquo;t extract any clauses from this document. The file may have been empty or in
          an unexpected format.
        </p>
      </div>
    );
  }

  const visibleStandard = showAllStandard ? standard : standard.slice(0, STANDARD_PREVIEW);

  return (
    <div>
      {flagged.length > 0 && (
        <section aria-label="Flagged clauses">
          <SectionRule label="Flagged clauses" count={`${flagged.length} of ${sorted.length}`} />
          {flagged.map((clause) => (
            <ClauseCard key={clause.id} clause={clause} />
          ))}
        </section>
      )}

      {standard.length > 0 && (
        <section aria-label="Standard clauses" className={flagged.length > 0 ? "mt-10" : ""}>
          <SectionRule label="Standard clauses" count={`${standard.length} of ${sorted.length}`} />
          <div className="border-border border-t">
            {visibleStandard.map((clause) => (
              <StandardRow key={clause.id} clause={clause} />
            ))}
          </div>

          {standard.length > STANDARD_PREVIEW && (
            <div className="pt-5">
              <button
                type="button"
                onClick={() => setShowAllStandard((v) => !v)}
                className="text-fg-2 border-edge hover:border-foreground hover:text-foreground border-b pb-[3px] font-mono text-[0.6875rem] leading-none font-medium tracking-[0.14em] uppercase transition-colors duration-150"
              >
                {showAllStandard
                  ? "Show fewer"
                  : `Show all ${standard.length} standard clauses`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function SectionRule({ label, count }: { label: string; count: string }) {
  return (
    <div className="mb-5 flex items-center gap-5">
      <p className="text-fg-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] whitespace-nowrap uppercase">
        {label}
      </p>
      <span aria-hidden className="bg-border h-px flex-1" />
      <p className="text-fg-4 font-mono text-[0.625rem] leading-none tracking-[0.14em] whitespace-nowrap uppercase">
        {count}
      </p>
    </div>
  );
}

function StandardRow({ clause }: { clause: ClauseDetail }) {
  const [open, setOpen] = useState(false);
  const scored = clause.risk_level !== null;

  return (
    <div className="border-line-2 border-b">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="hover:bg-hi focus-visible:ring-edge flex w-full items-center justify-between gap-4 px-1 py-4 text-left transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none focus-visible:-outline-offset-2"
      >
        <span className="flex min-w-0 items-center gap-3.5">
          <span
            aria-hidden
            className={`size-1.5 flex-none ${scored ? "bg-risk-low" : "bg-fg-4"}`}
          />
          <span className="text-fg-4 w-11 flex-none font-mono text-[0.6875rem] leading-none">
            § {clause.position}
          </span>
          <span className="text-fg-2 truncate text-[0.9375rem] leading-none font-light">
            {formatClauseType(clause.clause_type)}
            {scored ? ", standard" : ""}
          </span>
        </span>
        <span
          aria-hidden
          className="text-fg-4 flex-none font-mono text-[0.8125rem] leading-none"
        >
          {open ? "–" : "+"}
        </span>
      </button>

      {open && (
        <div className="px-1 pb-5">
          <p className="text-foreground max-w-[75ch] text-[0.9375rem] leading-[1.8] font-light">
            {normalizeContractText(clause.original_text)}
          </p>
          {clause.explanation && (
            <p className="text-fg-2 mt-3.5 max-w-[75ch] text-[0.875rem] leading-[1.7] font-light">
              {clause.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  );
}