"use client";

import { useEffect } from "react";
import { useContractStream } from "@/lib/hooks/use-contract-stream";
import type { StreamStatus } from "@/lib/hooks/use-contract-stream";

interface Step {
  key: StreamStatus;
  label: string;
}

const STEPS: Step[] = [
  { key: "queued", label: "Queued" },
  { key: "parsing", label: "Parse" },
  { key: "analyzing", label: "Analyze" },
  { key: "scoring", label: "Score" },
  { key: "redlining", label: "Redline" },
  { key: "complete", label: "Complete" },
];

const STEP_ORDER: StreamStatus[] = [
  "queued",
  "parsing",
  "analyzing",
  "scoring",
  "redlining",
  "complete",
];

interface Props {
  contractId: string;
  onStatusChange?: (status: StreamStatus) => void;
}

/**
 * Live pipeline stepper, fed by the SSE stream.
 *
 * Per MASTER.md this is the one place motion is not optional: the
 * active marker pulses because that pulse is what communicates work is
 * happening. Opacity only, never transform.
 */
export function ProgressTracker({ contractId, onStatusChange }: Props) {
  const stream = useContractStream(contractId);

  useEffect(() => {
    if (onStatusChange) onStatusChange(stream.status);
  }, [stream.status, onStatusChange]);

  const currentIndex = STEP_ORDER.indexOf(stream.status);
  const isFailed = stream.status === "failed";
  const isComplete = stream.status === "complete";
  const isError = stream.status === "error";

  return (
    <div className="bg-card border-border shadow-float-sm rounded-[2px] border">
      <div className="border-line-2 flex items-center justify-between gap-4 border-b px-5 py-4 md:px-6">
        <p className="text-fg-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
          Pipeline status
        </p>
        <p className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
          {Math.max(stream.currentStep, 0)} / {stream.totalSteps}
        </p>
      </div>

      <div className="px-5 pt-9 pb-8 md:px-6">
        <ol className="grid grid-cols-3 gap-y-8 md:grid-cols-6">
          {STEPS.map((step, index) => {
            const state = getStepState({ stepIndex: index, currentIndex, isFailed, isComplete });
            return (
              <StepCell
                key={step.key}
                step={step}
                state={state}
                isLast={index === STEPS.length - 1}
              />
            );
          })}
        </ol>

        <div className="mt-8">
          <StatusDetail
            status={stream.status}
            detail={stream.detail}
            error={stream.error}
            isError={isError}
            isFailed={isFailed}
            isComplete={isComplete}
          />
        </div>
      </div>
    </div>
  );
}

type StepState = "pending" | "active" | "complete" | "failed";

function getStepState({
  stepIndex,
  currentIndex,
  isFailed,
  isComplete,
}: {
  stepIndex: number;
  currentIndex: number;
  isFailed: boolean;
  isComplete: boolean;
}): StepState {
  if (isComplete) return "complete";
  if (isFailed && stepIndex === currentIndex) return "failed";
  if (isFailed && stepIndex < currentIndex) return "complete";
  if (stepIndex < currentIndex) return "complete";
  if (stepIndex === currentIndex) return "active";
  return "pending";
}

function StepCell({ step, state, isLast }: { step: Step; state: StepState; isLast: boolean }) {
  const done = state === "complete";

  return (
    <li className="relative flex flex-col items-center gap-3.5 text-center">
      {!isLast && (
        <span
          aria-hidden
          className={`absolute top-[9px] left-1/2 hidden h-px w-full md:block ${
            done ? "bg-fg-3" : "bg-border"
          }`}
        />
      )}

      <StepMarker state={state} />

      <span
        className={`font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] uppercase ${
          state === "pending"
            ? "text-fg-4"
            : state === "failed"
              ? "text-destructive-ink"
              : "text-fg-2"
        }`}
      >
        {step.label}
      </span>
    </li>
  );
}

function StepMarker({ state }: { state: StepState }) {
  const base =
    "relative z-[2] flex size-[19px] items-center justify-center font-mono text-[0.625rem] leading-none font-medium";

  if (state === "complete") {
    return (
      <span aria-hidden className={`${base} bg-foreground text-background`}>
        ✓
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span aria-hidden className={`${base} bg-destructive text-white`}>
        ×
      </span>
    );
  }
  if (state === "active") {
    return (
      <span aria-hidden className={`${base} border-foreground animate-pulse border-[1.5px]`}>
        <span className="bg-foreground size-[7px]" />
      </span>
    );
  }
  return <span aria-hidden className={`${base} border-fg-4 border`} />;
}

function StatusDetail({
  status,
  detail,
  error,
  isError,
  isFailed,
  isComplete,
}: {
  status: StreamStatus;
  detail: string;
  error: string | null;
  isError: boolean;
  isFailed: boolean;
  isComplete: boolean;
}) {
  if (isError) {
    return (
      <div className="border-destructive/40 bg-destructive/5 rounded-[2px] border px-4 py-3.5">
        <p className="text-destructive-ink mb-1.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase">
          Stream error
        </p>
        <p className="text-foreground text-[0.875rem] font-light">
          {error ?? "Lost connection to the analysis stream."}
        </p>
      </div>
    );
  }

  if (isFailed) {
    return (
      <div className="border-destructive/40 bg-destructive/5 rounded-[2px] border px-4 py-3.5">
        <p className="text-destructive-ink mb-1.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase">
          Pipeline failed
        </p>
        <p className="text-foreground text-[0.875rem] font-light">
          {detail || "Analysis didn't complete. The contract is preserved if you'd like to retry."}
        </p>
      </div>
    );
  }

  if (isComplete) {
    return (
      <p className="text-fg-2 text-[0.875rem] font-light">Analysis complete. Loading results…</p>
    );
  }

  if (status === "connecting") {
    return (
      <p className="text-fg-2 text-[0.875rem] font-light">Connecting to the analysis stream…</p>
    );
  }

  return <p className="text-fg-2 text-[0.875rem] font-light">{detail || "Working…"}</p>;
}
