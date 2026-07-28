/**
 * Landing "Specimen" section: a static mock of one analyzed clause.
 *
 * This is the ONLY place risk colour appears in the marketing register,
 * and it appears in its two sanctioned forms: filled pills and clause
 * highlights. Do not let these hues leak into surrounding chrome.
 *
 * Mobile drops clause 7.2, its margin note, and the redline affordance,
 * per the design. They are hidden rather than conditionally rendered so
 * the copy has a single source of truth.
 */

type Risk = "high" | "med" | "low";

const riskPill: Record<Risk, string> = {
  high: "bg-risk-high text-risk-high-foreground",
  med: "bg-risk-med text-risk-med-foreground",
  low: "bg-risk-low text-risk-low-foreground",
};

const riskOutline: Record<Risk, string> = {
  high: "border-risk-high-ink text-risk-high-ink",
  med: "border-risk-med-ink text-risk-med-ink",
  low: "border-risk-low-ink text-risk-low-ink",
};

function RiskPill({ risk, children }: { risk: Risk; children: React.ReactNode }) {
  return (
    <span
      className={`${riskPill[risk]} px-2 py-[5px] font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase`}
    >
      {children}
    </span>
  );
}

function NoteMarker({ risk, n }: { risk: Risk; n: number }) {
  return (
    <span
      aria-hidden
      className={`${riskOutline[risk]} flex size-4.5 flex-none items-center justify-center border font-mono text-[0.625rem] leading-none font-medium`}
    >
      {n}
    </span>
  );
}

export function Specimen() {
  return (
    <section id="product" className="bg-lift-page border-border border-b">
      <div className="mx-auto w-full max-w-350 px-5 pt-13 pb-14 md:px-10 md:pt-20 md:pb-22 lg:px-14 xl:px-18 xl:pt-26 xl:pb-28">
        <header className="mb-6.5 flex flex-col gap-4 md:mb-10.5 md:flex-row md:items-end md:justify-between md:gap-10">
          <div>
            <p className="text-fg-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.2em] uppercase">
              Specimen
            </p>
            <h2 className="font-display text-display-1 mt-3.5 font-medium md:mt-4">
              What you get back
            </h2>
          </div>
          <p className="text-fg-3 max-w-85 text-[0.9375rem] leading-[1.6] font-light">
            Every clause, side by side with a note in language you already speak.
          </p>
        </header>

        <div className="bg-card border-border shadow-float-lg overflow-hidden rounded-xs border">
          {/* Chrome bar */}
          <div className="border-border bg-background flex items-center justify-between gap-4 border-b px-4 py-3 md:px-5.5 md:py-3.5">
            <div className="flex items-center gap-2.5 md:gap-3.5">
              <span
                aria-hidden
                className="border-fg-3 size-2 flex-none border-[1.5px] md:size-2.25"
              />
              <span className="text-fg-2 font-mono text-[0.625rem] leading-none tracking-[0.12em] uppercase md:text-[0.6875rem] md:tracking-[0.14em]">
                MUTUAL_NDA_ACME.PDF
                <span className="md:hidden"> · Clause 7</span>
              </span>
            </div>
            <div className="text-fg-3 hidden items-center gap-6 font-mono text-[0.6875rem] leading-none tracking-[0.14em] uppercase md:flex">
              <span>Clause 7 · Indemnification</span>
              <span>24 clauses analyzed</span>
            </div>
          </div>

          {/* Body */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1px_minmax(0,480px)]">
            {/* Original text */}
            <div className="px-4.5 pt-5.5 pb-6 md:px-11 md:pt-10 md:pb-11.5">
              <p className="text-fg-3 mb-3.5 font-mono text-[0.5625rem] leading-none tracking-[0.2em] uppercase md:mb-5.5 md:text-[0.625rem]">
                Original text
              </p>

              <p className="text-foreground/86 text-[0.875rem] leading-[1.8] font-light md:mb-4.5 md:text-[1rem] md:leading-[1.85]">
                7.1&nbsp;&nbsp;The Receiving Party shall indemnify, defend and hold harmless the
                Disclosing Party, its affiliates, officers and agents from and against{" "}
                <mark className="bg-risk-high-soft text-foreground/86 px-0.5 py-px shadow-[inset_0_-1px_0_var(--risk-high)]">
                  any and all claims, losses, damages and expenses
                </mark>
                <sup className="text-risk-high-ink ml-1 font-mono text-[0.5625rem] font-medium md:text-[0.625rem]">
                  1
                </sup>{" "}
                arising out of or related to the Receiving Party&apos;s use or disclosure of
                Confidential Information.
              </p>

              <p className="text-foreground/86 hidden text-[1rem] leading-[1.85] font-light md:block">
                7.2&nbsp;&nbsp;The obligations in this Section shall{" "}
                <mark className="bg-risk-med-soft text-foreground/86 px-0.5 py-px shadow-[inset_0_-1px_0_var(--risk-med)]">
                  survive termination of this Agreement in perpetuity
                </mark>
                <sup className="text-risk-med-ink ml-1 font-mono text-[0.625rem] font-medium">
                  2
                </sup>{" "}
                and shall be binding upon successors and permitted assigns.
              </p>
            </div>

            {/* Divider */}
            <div aria-hidden className="bg-border hidden md:block" />

            {/* Margin notes */}
            <div className="border-border bg-card-raised flex flex-col gap-5 border-t px-4.5 pt-5.5 pb-6.5 md:gap-6.5 md:border-t-0 md:px-10 md:pt-10 md:pb-11.5">
              <p className="text-fg-3 hidden font-mono text-[0.625rem] leading-none tracking-[0.2em] uppercase md:block">
                Margin notes
              </p>

              <div className="flex gap-2 md:gap-3.5">
                <NoteMarker risk="high" n={1} />
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
                    <RiskPill risk="high">High risk</RiskPill>
                    <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
                      Confidence 0.94
                    </span>
                  </div>
                  <p className="text-foreground/82 text-[0.875rem] leading-[1.65] font-light md:text-[0.9375rem]">
                    Unlimited indemnity: covers &ldquo;any and all&rdquo; claims with no cap on
                    liability. Market standard for your role is a cap at 1x annual fees.
                  </p>
                </div>
              </div>

              <div aria-hidden className="bg-line-2 hidden h-px md:block" />

              <div className="hidden gap-3.5 md:flex">
                <NoteMarker risk="med" n={2} />
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
                    <RiskPill risk="med">Worth a look</RiskPill>
                    <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
                      Confidence 0.88
                    </span>
                  </div>
                  <p className="text-foreground/82 text-[0.9375rem] leading-[1.65] font-light">
                    Perpetual survival. Most mutual NDAs sunset these obligations three to five
                    years after termination.
                  </p>
                </div>
              </div>

              <div aria-hidden className="bg-line-2 h-px" />

              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <RiskPill risk="low">Standard</RiskPill>
                  <span className="text-fg-2 min-w-0 text-[0.8125rem] leading-snug font-light md:text-[0.875rem]">
                    Rest of clause matches template library.
                  </span>
                </div>
                <span className="text-fg-2 border-edge hidden flex-none border-b pb-[3px] font-mono text-[0.75rem] leading-none font-medium tracking-[0.12em] whitespace-nowrap uppercase md:inline">
                  Suggest redline
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
