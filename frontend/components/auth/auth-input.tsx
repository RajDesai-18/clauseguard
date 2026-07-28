"use client";

import { forwardRef, useId, useState } from "react";
import type { InputHTMLAttributes } from "react";

interface AuthInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  label: string;
  error?: string;
  helperText?: string;
  type?: InputHTMLAttributes<HTMLInputElement>["type"];
  /** Renders a Show/Hide text toggle at the right edge. Only meaningful for type="password". */
  withPasswordToggle?: boolean;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(function AuthInput(
  { label, error, helperText, className, type = "text", withPasswordToggle = false, ...inputProps },
  ref
) {
  const reactId = useId();
  const inputId = `auth-input-${reactId}`;
  const helperId = error || helperText ? `${inputId}-helper` : undefined;

  const [revealed, setRevealed] = useState(false);
  const isPasswordToggle = withPasswordToggle && type === "password";
  const effectiveType = isPasswordToggle && revealed ? "text" : type;

  const hasError = Boolean(error);

  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-fg-3 block font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase"
        >
          {label}
        </label>
        {isPasswordToggle && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className="text-fg-3 hover:text-foreground font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 [transition-timing-function:var(--ease-out-strong)]"
            aria-pressed={revealed}
            aria-controls={inputId}
          >
            {revealed ? "Hide" : "Show"}
          </button>
        )}
      </div>

      <input
        ref={ref}
        id={inputId}
        type={effectiveType}
        aria-invalid={hasError || undefined}
        aria-describedby={helperId}
        className={[
          "text-foreground mt-3 w-full bg-transparent py-2.5 text-[1rem] leading-[1.3]",
          "border-border border-0 border-b",
          "placeholder:text-fg-4 outline-none",
          "transition-colors duration-150 [transition-timing-function:var(--ease-out-strong)]",
          "focus:border-foreground",
          type === "password" && !revealed ? "tracking-[0.14em]" : "",
          hasError ? "border-destructive focus:border-destructive" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
        {...inputProps}
      />

      {(error || helperText) && (
        <p
          id={helperId}
          className={[
            "mt-2.5 text-[0.8125rem] leading-[1.5] font-light",
            hasError ? "text-destructive-ink" : "text-fg-3",
          ].join(" ")}
        >
          {error ?? helperText}
        </p>
      )}
    </div>
  );
});
