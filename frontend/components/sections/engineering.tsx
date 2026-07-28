import { CTAButton } from "@/components/ui/cta-button";

/**
 * Landing "Under the hood" section. Owns the #engineering anchor that
 * the hero's ghost CTA and the nav both target.
 *
 * Every claim here must be literally true of what is deployed. This is
 * the section a technical reader will check.
 */

const FACTS = [
  {
    label: "Pipeline",
    body: "5-stage saga pipeline: parse, classify, score, redline, finalize, with per-clause fan-out parallelism",
  },
  {
    label: "Resilience",
    body: "Circuit breaker with automatic model failover (GPT-5.1 → Gemini)",
  },
  {
    label: "Cost",
    body: "Three-layer cost control: exact-hash cache, semantic similarity at 0.92, then the model",
  },
  {
    label: "Streaming",
    body: "Live progress: Redis pub/sub streamed to the browser over SSE",
  },
  {
    label: "Observability",
    body: "OpenTelemetry tracing propagated from API through Celery workers",
  },
  {
    label: "Durability",
    body: "Nightly encrypted backups to R2, restore tested end to end",
  },
] as const;

export function Engineering() {
  return (
    <section id="engineering" className="bg-wash-right">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-[52px] pb-[56px] md:px-10 md:pt-[80px] md:pb-[88px] lg:px-14 xl:px-18 xl:pt-[104px] xl:pb-[112px]">
        <header className="mb-8 flex flex-col gap-4 md:mb-[52px] md:flex-row md:items-end md:justify-between md:gap-10">
          <div>
            <p className="text-fg-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.2em] uppercase">
              Engineering
            </p>
            <h2 className="font-display text-display-1 mt-3.5 font-medium md:mt-4">
              Under the hood
            </h2>
          </div>
          <p className="text-fg-3 max-w-[420px] text-[0.9375rem] leading-[1.7] font-light md:text-[1rem]">
            Solo-built as a production distributed system, deployed, traced, and disaster-recovery
            tested.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {FACTS.map((fact) => (
            <li
              key={fact.label}
              className="bg-lift border-border shadow-float-sm rounded-[2px] border px-6 pt-7 pb-8 md:px-7 md:pt-[30px] md:pb-[34px]"
            >
              <p className="text-fg-3 mb-4 font-mono text-[0.625rem] leading-none tracking-[0.2em] uppercase md:mb-5">
                {fact.label}
              </p>
              <p className="text-foreground/90 text-[1rem] leading-[1.55] md:text-[1.0625rem]">
                {fact.body}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-9 md:mt-11">
          <CTAButton
            variant="ghost"
            href="https://github.com/RajDesai-18/clauseguard"
            withArrow
            className="w-full md:w-auto"
          >
            Read the source on GitHub
          </CTAButton>
        </div>
      </div>
    </section>
  );
}
