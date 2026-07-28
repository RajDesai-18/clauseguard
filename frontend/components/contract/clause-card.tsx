"use client";

import { useState } from "react";
import type { ClauseDetail, ClauseRiskLevel } from "@/lib/api/api-client";

/**
 * A flagged clause, shown as a full annotated card: original text on
 * the left, margin notes on the right. Mirrors the Specimen section on
 * the landing page, which is the promise this view has to keep.
 *
 * Only red and yellow clauses render as cards. Green and unscored
 * clauses go to the compact list in ClauseList.
 *
 * NOTE: the design highlights specific phrases within the original
 * text. The API returns no annotation offsets, so the text renders
 * plain. Adding highlights means returning character ranges from the
 * scoring step.
 */

const RISK: Record<"red" | "yellow", { edge: string; pill: string; label: string }> = {
  red: {
    edge: "border-l-risk-high",
    pill: "bg-risk-high text-risk-high-foreground",
    label: "High risk",
  },
  yellow: {
    edge: "border-l-risk-med",
    pill: "bg-risk-med text-risk-med-foreground",
    label: "Medium risk",
  },
};

const LABEL =
  "text-fg-4 font-mono text-[0.625rem] leading-none tracking-[0.2em] uppercase";

export function ClauseCard({ clause }: { clause: ClauseDetail }) {
  const [copied, setCopied] = useState(false);
  const risk = RISK[clause.risk_level as "red" | "yellow"];
  const original = normalizeContractText(clause.original_text);

  const handleCopy = async () => {
    if (!clause.suggested_redline) return;
    try {
      await navigator.clipboard.writeText(clause.suggested_redline);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked by permissions or an insecure origin.
      // The text is selectable, so failing silently is acceptable.
    }
  };

  return (
    <article
      className={`bg-card border-border shadow-float-sm mb-5 rounded-[2px] border border-l-2 ${risk.edge}`}
    >
      <header className="border-line-2 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 md:px-6">
        <h3 className="text-fg-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
          § {clause.position} {formatClauseType(clause.clause_type)}
        </h3>
        <div className="flex items-center gap-3">
          <span
            className={`${risk.pill} px-2 py-[5px] font-mono text-[0.5625rem] leading-none font-medium tracking-[0.14em] uppercase`}
          >
            {risk.label}
          </span>
          {clause.confidence !== null && (
            <span className="text-fg-4 font-mono text-[0.625rem] leading-none tracking-[0.12em] uppercase">
              Confidence {clause.confidence.toFixed(2)}
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1px_452px]">
        <div className="px-5 pt-7 pb-8 md:px-[30px]">
          <p className={`${LABEL} mb-4`}>Original text</p>
          <p className="text-foreground text-[0.9375rem] leading-[1.85] font-light md:text-[1rem]">
            {original}
          </p>
        </div>

        <div aria-hidden className="bg-border hidden lg:block" />

        <div className="border-line-2 bg-card-raised flex flex-col gap-6 border-t px-5 pt-7 pb-8 md:px-7 lg:border-t-0">
          {clause.explanation && (
            <div>
              <p className={`${LABEL} mb-3.5`}>What this means</p>
              <p className="text-foreground text-[0.9375rem] leading-[1.7] font-light">
                {clause.explanation}
              </p>
            </div>
          )}

          {clause.market_comparison && (
            <div>
              <p className={`${LABEL} mb-2.5`}>Market standard</p>
              <p className="text-fg-2 text-[0.9375rem] leading-[1.7] font-light">
                {clause.market_comparison}
              </p>
            </div>
          )}

          {clause.suggested_redline && (
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <p className={LABEL}>Suggested redline</p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-fg-3 hover:text-foreground font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] whitespace-nowrap uppercase transition-colors duration-150"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <blockquote className="border-fg-4 text-fg-2 border-l-2 py-1 pl-4 text-[0.9375rem] leading-[1.7] font-light">
                {clause.suggested_redline}
              </blockquote>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function formatClauseType(snake: string): string {
  return snake
    .split("_")
    .map((w) => (w.length === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

/**
 * PDF parsers preserve column-based line breaks. Single newlines within
 * a paragraph become spaces; double newlines (paragraph breaks) are
 * preserved. Collapses indentation runs the parser leaves behind.
 */
export function normalizeContractText(text: string): string {
  return text
    .trim()
    .replace(/(?<!\n)\n(?!\n)/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export type { ClauseRiskLevel };