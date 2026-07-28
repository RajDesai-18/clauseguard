"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { RiskPill } from "@/components/ui/risk-pill";
import { StatusBadge } from "@/components/ui/status-badge";
import { ClauseList } from "@/components/contract/clause-list";
import type { ContractStatus } from "@/components/ui/status-badge";
import type { StreamStatus } from "@/lib/hooks/use-contract-stream";
import { ProgressTracker } from "@/components/upload/progress-tracker";
import { getContractClient, listClausesClient, type ClauseDetail } from "@/lib/api/api-client";

const PROCESSING_STATUSES: ContractStatus[] = ["queued", "parsing", "analyzing", "scoring"];

// How many times to re-poll clauses when a contract completes but the
// finalize step hasn't flushed clause rows yet, and how long to wait
// between attempts. Bounded so a genuinely clause-less contract (e.g. a
// degraded one) doesn't poll forever.
const CLAUSE_REFETCH_ATTEMPTS = 4;
const CLAUSE_REFETCH_DELAY_MS = 800;

interface Contract {
  id: string;
  file_name: string;
  contract_type: string | null;
  status: string;
  overall_risk: "low" | "medium" | "high" | null;
  clause_count: number;
  created_at: string;
  analyzed_at: string | null;
  summary: string | null;
  degraded_reason: string | null;
}

interface Props {
  contract: Contract;
  clauses: ClauseDetail[];
}

export function ContractDetailView({ contract: initialContract, clauses: initialClauses }: Props) {
  const [status, setStatus] = useState<ContractStatus>(initialContract.status as ContractStatus);
  const [contract, setContract] = useState(initialContract);
  const [clauses, setClauses] = useState(initialClauses);
  const isProcessing = PROCESSING_STATUSES.includes(status);

  // When the contract reaches a terminal status (typically via SSE while
  // the user watches), refetch the contract record so summary/risk/
  // degraded_reason reflect the final state.
  useEffect(() => {
    if (isProcessing) return;
    if (status === contract.status) return;

    let cancelled = false;

    getContractClient(initialContract.id)
      .then((data) => {
        if (!cancelled) setContract(data);
      })
      .catch(() => {
        // Silent: page already shows initial data. Refresh to retry.
      });

    return () => {
      cancelled = true;
    };
  }, [isProcessing, status, contract.status, initialContract.id]);

  // Refetch clauses when the contract completes with none loaded.
  //
  // On a fresh upload the page first renders mid-pipeline with zero
  // clauses. When SSE flips status to "complete", the server-fetched
  // clause prop is stale (empty). We refetch client-side, with a short
  // bounded retry to cover the brief window where finalize hasn't
  // flushed clause rows yet. Degraded and failed contracts are skipped:
  // zero clauses is their correct terminal state, so polling is wasted.
  useEffect(() => {
    if (status !== "complete") return;
    if (clauses.length > 0) return;
    if (contract.degraded_reason !== null) return;

    let cancelled = false;

    const poll = async (attempt: number): Promise<void> => {
      try {
        const res = await listClausesClient(initialContract.id);
        if (cancelled) return;

        if (res.clauses.length > 0) {
          setClauses(res.clauses);
          return;
        }
      } catch {
        // Treat a fetch error like an empty result: fall through to retry
        // or give up. The page stays usable either way.
      }

      if (!cancelled && attempt < CLAUSE_REFETCH_ATTEMPTS) {
        setTimeout(() => {
          if (!cancelled) void poll(attempt + 1);
        }, CLAUSE_REFETCH_DELAY_MS);
      }
    };

    void poll(1);

    return () => {
      cancelled = true;
    };
  }, [status, clauses.length, contract.degraded_reason, initialContract.id]);

  const handleStreamStatusChange = (next: StreamStatus) => {
    if (
      next === "queued" ||
      next === "parsing" ||
      next === "analyzing" ||
      next === "scoring" ||
      next === "complete" ||
      next === "failed"
    ) {
      setStatus(next);
    }
  };

  const flagged = clauses.filter(
    (c) => c.risk_level === "red" || c.risk_level === "yellow"
  ).length;

  return (
    <div>
      <header className="border-border border-b pb-6">
        <Link
          href="/dashboard"
          className="text-fg-3 hover:text-foreground mb-5 inline-flex items-center gap-2 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase transition-colors duration-150"
        >
          <ArrowLeft className="size-3" strokeWidth={1.5} aria-hidden />
          Dashboard
        </Link>

        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-10">
          <div className="min-w-0">
            <h1 className="font-display text-[1.5rem] leading-[1.1] font-medium tracking-[-0.028em] break-all md:text-[2.125rem]">
              {contract.file_name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 md:gap-x-[18px]">
              {contract.contract_type && (
                <span className="text-fg-2 border-border border px-2.5 py-1.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase">
                  {contract.contract_type}
                </span>
              )}
              <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
                Uploaded {formatDocDate(contract.created_at)}
              </span>

              {contract.overall_risk && (
                <>
                  <span aria-hidden className="bg-border hidden h-3 w-px md:block" />
                  <RiskPill level={contract.overall_risk} />
                </>
              )}

              {clauses.length > 0 && (
                <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
                  {clauses.length} clauses · {flagged} flagged
                </span>
              )}
            </div>
          </div>

          {status === "complete" && (
            <a
              href={`/api/contracts/${initialContract.id}/export`}
              download
              className="bg-foreground text-background shadow-float-sm shrink-0 self-start rounded-[2px] px-5 py-3.5 text-[0.875rem] leading-none font-medium transition-opacity duration-200 hover:opacity-90"
            >
              Export DOCX
            </a>
          )}
        </div>
      </header>

      <div className="mt-9">
        {isProcessing ? (
          <ProgressTracker
            contractId={initialContract.id}
            onStatusChange={handleStreamStatusChange}
          />
        ) : (
          <CompletionView contract={contract} clauses={clauses} />
        )}
      </div>
    </div>
  );
}

/** "JUL 24 2026" — absolute, mono-friendly, unambiguous across locales. */
function formatDocDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    .replace(/,/g, "")
    .toUpperCase();
}

function CompletionView({ contract, clauses }: { contract: Contract; clauses: ClauseDetail[] }) {
  if (contract.status === "failed") {
    return (
      <div className="border-destructive/40 bg-destructive/5 rounded-[2px] border px-6 py-7">
        <p className="text-destructive-ink mb-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
          Analysis failed
        </p>
        <p className="text-foreground max-w-[640px] text-[0.9375rem] leading-[1.65] font-light">
          The pipeline didn&rsquo;t complete for this contract. The file is still stored and we can
          retry it in a future session.
        </p>
      </div>
    );
  }

  const isDegraded = contract.degraded_reason !== null;

  // Tier 1 degradation: the document was parsed but never split into
  // clauses (LLM was down at split time), so there is nothing to list.
  // Show the banner alone rather than an empty clause section.
  const hasClauses = clauses.length > 0;

  return (
    <div>
      {isDegraded && <DegradedBanner reason={contract.degraded_reason as string} />}

      {contract.summary && (
        <section className="mb-9">
          <p className="text-fg-3 mb-3.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
            {isDegraded ? "Document saved" : "Summary"}
          </p>
          <p className="text-foreground max-w-[720px] text-[1rem] leading-[1.75] font-light">
            {contract.summary}
          </p>
        </section>
      )}

      {hasClauses ? (
        <>
          <p className="text-fg-3 mb-4.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
            {contract.clause_count} clauses analyzed
          </p>
          <ClauseList clauses={clauses} />
        </>
      ) : (
        !isDegraded && (
          <p className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.2em] uppercase">
            Document parsed without analysis
          </p>
        )
      )}
    </div>
  );
}

function DegradedBanner({ reason }: { reason: string }) {
  return (
    <div
      role="status"
      className="bg-risk-med-soft border-risk-med mb-9 rounded-[2px] border px-6 py-5"
    >
      <p className="text-risk-med-ink mb-3.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
        Analysis unavailable
      </p>
      <p className="text-foreground max-w-[640px] text-[0.9375rem] leading-[1.65] font-light">
        {reason}
      </p>
    </div>
  );
}