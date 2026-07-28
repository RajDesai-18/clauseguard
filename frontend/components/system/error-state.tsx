import type { ReactNode } from "react";

/**
 * Inline error surface for handled, in-content failures, e.g. an API
 * call that failed at a page or section level. Distinct from the
 * route-level error.tsx boundary (which catches *unexpected* throws and
 * takes over the whole content area); this is a composed block the page
 * renders deliberately when it knows something failed.
 *
 * Surfaces the backend's structured error message and, when present, the
 * request_id as a support reference, so users can quote it instead of
 * screenshotting a stack trace.
 */
export function ErrorState({
  title = "Something went wrong",
  message,
  requestId,
  action,
}: {
  title?: string;
  message: string;
  requestId?: string;
  action?: ReactNode;
}) {
  return (
    <div role="alert" className="border-destructive/40 bg-destructive/5 rounded-[2px] border p-6">
      <p className="text-destructive-ink mb-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.2em] uppercase">
        {title}
      </p>
      <p className="text-foreground max-w-[640px] text-[0.9375rem] leading-[1.65] font-light">
        {message}
      </p>

      {requestId && (
        <p className="text-fg-4 mt-4 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
          Reference {requestId}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
