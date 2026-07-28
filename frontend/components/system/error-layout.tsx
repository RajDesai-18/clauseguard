import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";

/**
 * Full-page shell for the route error boundary and 404. Chrome-less by
 * design: a wordmark bar, the message, and the way out. No navigation,
 * because someone who is lost needs an exit, not more choices.
 */
export function ErrorLayout({
  eyebrow,
  heading,
  body,
  reference,
  actions,
}: {
  eyebrow: string;
  heading: ReactNode;
  body: string;
  reference?: string;
  actions: ReactNode;
}) {
  return (
    <div className="bg-wash flex min-h-screen flex-col">
      <header className="border-border flex h-16 items-center gap-3 border-b px-5 md:h-[76px] md:px-10 lg:px-14">
        <LogoMark size="lg" />
        <span className="font-display text-[1rem] leading-none font-semibold tracking-[-0.01em]">
          ClauseGuard
        </span>
      </header>

      <main className="flex flex-1 items-center px-5 py-16 md:px-10 md:py-20 lg:px-14">
        <div className="max-w-[840px]">
          <p className="text-fg-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.24em] uppercase">
            {eyebrow}
          </p>

          <h1 className="font-display mt-7 text-[2.5rem] leading-[0.98] font-medium tracking-[-0.035em] text-pretty md:mt-8 md:text-[4rem] lg:text-[5.25rem]">
            {heading}
          </h1>

          <p className="text-fg-2 mt-6 max-w-[520px] text-[1rem] leading-[1.6] font-light md:mt-7 md:text-[1.1875rem]">
            {body}
          </p>

          {reference && (
            <p className="text-fg-4 mt-7 font-mono text-[0.6875rem] leading-none tracking-[0.16em] uppercase">
              Reference {reference}
            </p>
          )}

          <div className="mt-9 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-[22px] md:mt-11">
            {actions}
          </div>
        </div>
      </main>

      <footer className="border-border text-fg-4 border-t px-5 py-6 font-mono text-[0.625rem] leading-none tracking-[0.18em] uppercase md:px-10 lg:px-14">
        clauseguard.dev
      </footer>
    </div>
  );
}

/** Filled primary action shared by both error pages. */
export const errorPrimaryClass =
  "bg-foreground text-background shadow-float-sm rounded-[2px] px-6 py-4 text-[0.9375rem] leading-none font-medium transition-opacity duration-200 hover:opacity-90";

/** Mono underlined secondary action. */
export const errorSecondaryClass =
  "text-fg-2 border-edge hover:border-foreground hover:text-foreground border-b pb-1 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150";
