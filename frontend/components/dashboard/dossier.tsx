"use client";

import Link from "next/link";
import { useState } from "react";
import { FileText, Download, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RiskPill } from "@/components/ui/risk-pill";

import { ApiError, deleteContract } from "@/lib/api/api-client";
import type { ContractSummary } from "@/lib/api/api-client";

const PROCESSING_STATUSES = ["queued", "parsing", "analyzing", "scoring"];

/** Coarse stage fill. Deliberately NOT a percentage: the API returns no
 *  progress figure, and inventing one would be a lie in a product whose
 *  pitch is that it shows its work. */
const STAGE: Record<string, { label: string; fill: string }> = {
  queued: { label: "Queued", fill: "12%" },
  parsing: { label: "Parsing", fill: "35%" },
  analyzing: { label: "Analyzing", fill: "62%" },
  scoring: { label: "Scoring", fill: "85%" },
};

const GRID =
  "grid grid-cols-[1fr_40px] md:grid-cols-[1fr_96px_148px_108px_40px] lg:grid-cols-[1fr_96px_148px_108px_92px_116px_40px] gap-4 items-center";

/**
 * The interactive piece of the dashboard. Owns the contracts list state
 * so delete mutations update the stats, the table, and the empty state
 * in lockstep without a full refresh. The Server Component passes the
 * initial fetch in as `initialContracts`; that snapshot is kept for
 * restore-on-failure if a delete errors.
 */
export function Dossier({ initialContracts }: { initialContracts: ContractSummary[] }) {
  const [contracts, setContracts] = useState(initialContracts);
  const [pendingDelete, setPendingDelete] = useState<ContractSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const total = contracts.length;
  const highRisk = contracts.filter((c) => c.overall_risk === "high").length;
  const processing = contracts.filter((c) => PROCESSING_STATUSES.includes(c.status)).length;

  const handleDeleteRequest = (contract: ContractSummary) => {
    setPendingDelete(contract);
    setDeleteError(null);
  };

  const handleDeleteCancel = () => {
    if (isDeleting) return;
    setPendingDelete(null);
    setDeleteError(null);
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;

    const target = pendingDelete;
    setIsDeleting(true);
    setDeleteError(null);

    // Optimistic removal — drop the row immediately for a snappy feel.
    setContracts((prev) => prev.filter((c) => c.id !== target.id));

    try {
      await deleteContract(target.id);
      setPendingDelete(null);
    } catch (err) {
      // Restore the row at its original position from the props snapshot.
      setContracts((prev) => {
        const originalIndex = initialContracts.findIndex((c) => c.id === target.id);
        if (originalIndex < 0) return [...prev, target];
        const next = [...prev];
        next.splice(originalIndex, 0, target);
        return next;
      });
      setDeleteError(
        err instanceof ApiError
          ? `Couldn't delete the contract (${err.status}).`
          : "Couldn't delete the contract. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <section
        aria-label="Summary"
        className="bg-border border-border mt-8 grid grid-cols-1 gap-px rounded-[2px] border sm:grid-cols-3 md:mt-10"
      >
        <StatCard label="Total contracts" value={total} sub={sinceLabel(contracts)} />
        <StatCard label="High risk" value={highRisk} sub="Needs review" risk={highRisk > 0} />
        <StatCard label="In progress" value={processing} sub="Analyzing now" />
      </section>

      <section aria-label="Contract list" className="mt-10 md:mt-12">
        {contracts.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr>
                  <th colSpan={7} className="p-0">
                    <div
                      className={`${GRID} text-fg-3 border-border border-b px-1 pb-3.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] uppercase`}
                    >
                      <span className="text-left">File</span>
                      <span className="hidden text-left md:block">Type</span>
                      <span className="hidden text-left md:block">Status</span>
                      <span className="hidden text-left md:block">Risk</span>
                      <span className="hidden text-left lg:block">Clauses</span>
                      <span className="hidden text-left lg:block">Uploaded</span>
                      <span className="sr-only">Actions</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c) => (
                  <ContractRow
                    key={c.id}
                    contract={c}
                    onDeleteRequest={() => handleDeleteRequest(c)}
                  />
                ))}
              </tbody>
            </table>

            <p className="text-fg-3 mt-5 px-1 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
              Showing {total} of {total}
            </p>
          </>
        )}
      </section>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) handleDeleteCancel();
        }}
      >
        <DialogContent className="border-border bg-card shadow-float w-[488px] max-w-[calc(100vw-2rem)] rounded-[2px] border p-[34px]">
          <DialogHeader>
            <DialogTitle className="font-display text-[1.375rem] leading-tight font-medium">
              Delete contract?
            </DialogTitle>
            <DialogDescription className="text-fg-2 mt-3 text-[0.9375rem] leading-[1.65] font-light">
              This will permanently delete{" "}
              <span className="text-foreground font-normal">{pendingDelete?.file_name}</span> and
              all of its analysis. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <div className="border-destructive/40 bg-destructive/5 text-destructive-ink mt-4 rounded-[2px] border px-3 py-2 text-[0.8125rem]">
              {deleteError}
            </div>
          )}

          <DialogFooter className="mt-7 gap-2.5">
            <button
              type="button"
              onClick={handleDeleteCancel}
              disabled={isDeleting}
              className="border-edge text-fg-2 hover:border-foreground/50 hover:text-foreground focus-visible:ring-edge inline-flex items-center justify-center rounded-[2px] border px-5 py-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive focus-visible:ring-destructive/40 inline-flex items-center justify-center rounded-[2px] px-5 py-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] text-white uppercase transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
            >
              {isDeleting ? "Deleting…" : "Delete contract"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** "JUL 24 2026" — absolute, mono-friendly, unambiguous across locales. */
function formatDocDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    .replace(/,/g, "")
    .toUpperCase();
}

function sinceLabel(contracts: ContractSummary[]): string {
  if (contracts.length === 0) return "No uploads yet";
  const oldest = contracts.reduce((a, c) => (c.created_at < a.created_at ? c : a));
  const d = new Date(oldest.created_at);
  if (Number.isNaN(d.getTime())) return "";
  return `Since ${d.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
}

function DocGlyph({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`border-fg-4 flex flex-none items-end justify-center border pb-1 ${className}`}
    >
      <span className="bg-fg-4 block h-px w-1.5" />
    </span>
  );
}

function StatCard({
  label,
  value,
  sub,
  risk = false,
}: {
  label: string;
  value: number;
  sub: string;
  risk?: boolean;
}) {
  return (
    <div className="bg-background px-7 pt-6 pb-7">
      <p className="text-fg-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
        {label}
      </p>
      <p
        className={`font-display mt-4 text-[2.625rem] leading-none font-medium tracking-[-0.03em] ${
          risk ? "text-risk-high-ink" : "text-foreground"
        }`}
      >
        {value}
      </p>
      <p className="text-fg-3 mt-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
        {sub}
      </p>
    </div>
  );
}

function ContractRow({
  contract,
  onDeleteRequest,
}: {
  contract: ContractSummary;
  onDeleteRequest: () => void;
}) {
  const stage = STAGE[contract.status];

  return (
    <tr>
      <td colSpan={7} className="p-0">
        <div
          className={`${GRID} border-line-2 hover:bg-hi border-b px-1 py-5 transition-colors duration-150`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <DocGlyph className="h-[18px] w-[14px]" />
            <Link
              href={`/contract/${contract.id}`}
              className="text-foreground truncate text-[0.9375rem] leading-[1.3] hover:underline"
            >
              {contract.file_name}
            </Link>
          </div>

          <span className="text-fg-2 hidden font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase md:block">
            {contract.contract_type ?? "—"}
          </span>

          <div className="hidden md:block">
            {stage ? (
              <span className="flex items-center gap-2.5">
                <span aria-hidden className="bg-border relative block h-0.5 w-20">
                  <span
                    className="bg-fg-2 absolute inset-y-0 left-0"
                    style={{ width: stage.fill }}
                  />
                </span>
                <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.1em]">
                  {stage.label}
                </span>
              </span>
            ) : (
              <span className="text-fg-2 text-[0.875rem] leading-none font-light">
                {contract.status === "failed" ? "Failed" : "Analyzed"}
              </span>
            )}
          </div>

          <div className="hidden md:block">
            {contract.overall_risk ? (
              <RiskPill level={contract.overall_risk} />
            ) : (
              <span className="text-fg-4 font-mono text-[0.6875rem] leading-none tracking-[0.12em]">
                —
              </span>
            )}
          </div>

          <span className="text-fg-2 hidden font-mono text-[0.8125rem] leading-none lg:block">
            {contract.clause_count > 0 ? contract.clause_count : "—"}
          </span>

          <span className="text-fg-3 hidden font-mono text-[0.625rem] leading-none tracking-[0.1em] lg:block">
            {formatDocDate(contract.created_at)}
          </span>

          <div className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`Actions for ${contract.file_name}`}
                className="text-fg-4 hover:text-foreground focus-visible:ring-edge inline-flex h-7 w-7 items-center justify-center rounded-[2px] font-mono text-[0.9375rem] leading-none font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
              >
                ···
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="border-border bg-popover shadow-float w-[180px] rounded-[2px] border p-1"
              >
                <DropdownMenuItem asChild>
                  <Link
                    href={`/contract/${contract.id}`}
                    className="text-fg-2 focus:bg-hi focus:text-foreground flex cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-[0.875rem] font-light"
                  >
                    <FileText className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                    View analysis
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a
                    href={`/api/contracts/${contract.id}/export`}
                    className="text-fg-2 focus:bg-hi focus:text-foreground flex cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-[0.875rem] font-light"
                  >
                    <Download className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                    Export DOCX
                  </a>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-line-2 my-1 h-px" />
                <DropdownMenuItem
                  onSelect={onDeleteRequest}
                  className="text-destructive-ink focus:bg-destructive/10 focus:text-destructive-ink flex cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-[0.875rem] font-light"
                >
                  <Trash2 className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </td>
    </tr>
  );
}

function EmptyState() {
  return (
    <div className="border-border flex flex-col items-center rounded-[2px] border border-dashed px-10 py-16 text-center md:py-24">
      <span
        aria-hidden
        className="border-fg-4 flex h-[38px] w-[30px] items-end justify-center border pb-[7px]"
      >
        <span className="bg-fg-4 block h-px w-3" />
      </span>

      <h2 className="font-display mt-7 mb-3 text-[1.875rem] leading-tight font-medium tracking-[-0.026em]">
        Your dossier is empty
      </h2>
      <p className="text-fg-2 max-w-[460px] text-[1rem] leading-[1.65] font-light">
        Upload a PDF or DOCX and ClauseGuard will return a clause-by-clause risk breakdown in under
        a minute.
      </p>

      <Link
        href="/upload"
        className="bg-foreground text-background shadow-float-sm mt-7 rounded-[2px] px-6 py-4 text-[0.875rem] leading-none font-medium transition-opacity duration-200 hover:opacity-90"
      >
        Upload contract
      </Link>

      <p className="text-fg-3 mt-4.5 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
        Two free analyses · No card required
      </p>
    </div>
  );
}
