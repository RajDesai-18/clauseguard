/**
 * Landing trust strip.
 *
 * An inverted band: light on the dark page, dark on the light one.
 * .surface-invert flips the core tokens locally, so everything inside
 * uses ordinary utilities and resolves to the opposite theme.
 *
 * The mechanism claim here is deliberately concrete and true. Do not
 * replace it with a cache hit-rate figure; none has been measured.
 */

const MARKS = ["Evidence-first", "Transparent confidence", "Not legal advice"] as const;

export function Trust() {
  return (
    <section className="surface-invert bg-band text-foreground">
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-8 px-5 py-12 md:grid-cols-[1.15fr_1fr] md:gap-12 md:px-10 md:py-16 lg:gap-[72px] lg:px-14 xl:px-18 xl:pt-[76px] xl:pb-[72px]">
        <p className="font-display text-display-3 leading-[1.35] font-medium text-pretty">
          &ldquo;ClauseGuard isn&apos;t a lawyer. It&apos;s a tool that reads carefully, remembers
          what it&apos;s seen, and shows its work.&rdquo;
        </p>

        <div>
          <p className="text-fg-2 text-[0.9375rem] leading-[1.7] font-light md:text-[1rem]">
            Every clause is checked against a shared semantic cache and 40 market-standard clause
            templates before a model is ever called.
          </p>

          <ul className="mt-6 flex flex-wrap gap-2.5 md:mt-[26px]">
            {MARKS.map((mark) => (
              <li
                key={mark}
                className="text-fg-2 border-edge border px-2.5 py-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase"
              >
                {mark}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
