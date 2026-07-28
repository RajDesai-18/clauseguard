import { CTAButton } from "@/components/ui/cta-button";

/**
 * Landing hero.
 *
 * Full-bleed section with its own wash and bottom rule; the inner
 * container carries the shared 1400px max-width and gutter scale so the
 * headline's left edge lines up with the nav logo.
 *
 * The serif italic on "fine print" is the once-per-page accent.
 */
export function Hero() {
  return (
    <section id="hero" className="bg-wash-hero border-border border-b">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-[52px] pb-[56px] md:px-10 md:pt-[88px] md:pb-[80px] lg:px-14 xl:px-18 xl:pt-[132px] xl:pb-[118px]">
        <div className="max-w-[1000px]">
          <h1 className="font-display text-display-hero font-medium text-pretty">
            Read the <span className="font-editorial tracking-[-0.01em]">fine print</span> before
            you sign it.
          </h1>

          <p className="text-fg-2 mt-6 max-w-[620px] text-[1rem] leading-[1.6] font-light text-pretty md:mt-[34px] md:text-[1.1875rem] md:leading-[1.62]">
            Upload an NDA, MSA, or SOW and get a plain-English risk breakdown, clause by clause,
            with redlines you can send back. Built for people who don&apos;t have a lawyer on
            retainer.
          </p>

          <div className="mt-[30px] flex flex-col gap-3 md:mt-11 md:flex-row md:items-center md:gap-3.5">
            <CTAButton variant="primary" href="/upload" withArrow className="w-full md:w-auto">
              Analyze a contract
            </CTAButton>
            <CTAButton variant="ghost" href="#engineering" className="w-full md:w-auto">
              See how it&apos;s built
            </CTAButton>
          </div>

          <p className="text-label-lg text-fg-2 mt-5 font-mono tracking-[0.18em] uppercase md:mt-6.5">
            Two free analyses · No card required
          </p>
        </div>
      </div>
    </section>
  );
}
