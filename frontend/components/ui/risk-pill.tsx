type Level = "low" | "medium" | "high";

const FILL: Record<Level, string> = {
  low: "bg-risk-low text-risk-low-foreground",
  medium: "bg-risk-med text-risk-med-foreground",
  high: "bg-risk-high text-risk-high-foreground",
};

/**
 * Risk pill. One of the three sanctioned homes for risk colour, along
 * with clause highlights and risk stat numbers. Filled base hue with
 * --pill-fg, which is theme-invariant because the fill is too.
 */
export function RiskPill({ level }: { level: Level }) {
  return (
    <span
      className={`${FILL[level]} inline-block px-2 py-[5px] font-mono text-[0.5625rem] leading-none font-medium tracking-[0.14em] uppercase`}
    >
      {level}
    </span>
  );
}