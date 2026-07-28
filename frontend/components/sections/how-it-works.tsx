/**
 * Landing "How it works" section.
 *
 * The three cells are separated by 1px gaps rendered as background
 * bleed-through: the grid is bg-border with gap-px, cells are
 * bg-background. Cheaper than per-cell borders and avoids doubling.
 */

const STEPS = [
  {
    n: "01",
    title: "Upload it",
    body: "PDF or DOCX, parsed and split into clauses.",
  },
  {
    n: "02",
    title: "Watch it read",
    body: "Live progress as every clause is classified and scored, usually under a minute.",
  },
  {
    n: "03",
    title: "Send the redlines",
    body: "Plain-English explanations and suggested revisions, exportable as a Word doc.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how" className="border-border border-b">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-[52px] pb-[56px] md:px-10 md:pt-[80px] md:pb-[88px] lg:px-14 xl:px-18 xl:pt-[104px] xl:pb-[110px]">
        <p className="text-fg-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.2em] uppercase">
          How it works
        </p>

        <h2 className="font-display text-display-1 mt-3.5 mb-[26px] max-w-[640px] font-medium md:mt-4 md:mb-14">
          Three steps, about a minute.
        </h2>

        <div className="bg-border border-border grid grid-cols-1 gap-px border-t border-b md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.n}
              className="bg-background px-[18px] py-7 md:px-10 md:pt-[38px] md:pb-11"
            >
              <p className="text-fg-3 font-mono text-[0.6875rem] leading-none tracking-[0.18em]">
                {step.n}
              </p>
              <h3 className="font-display text-display-4 mt-4 mb-3 font-medium md:mt-6 md:mb-3.5">
                {step.title}
              </h3>
              <p className="text-fg-2 text-[0.9375rem] leading-[1.7] font-light md:text-[1rem]">
                {step.body}
              </p>
            </div>
          ))}
        </div>

        <p className="text-fg-3 mt-7 max-w-[660px] text-[0.9375rem] leading-[1.75] font-light md:mt-[38px] md:text-[1rem]">
          Your first two analyses are on us. After that, bring your own OpenAI key and analyze
          without limits, encrypted, removable anytime, billed by OpenAI to you.
        </p>
      </div>
    </section>
  );
}
