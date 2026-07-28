import Link from "next/link";

type LogoSize = "md" | "lg" | "responsive";
type MarkSize = "sm" | "md" | "lg" | "responsive";

interface LogoProps {
  asLink?: boolean;
  size?: LogoSize;
  className?: string;
}

interface LogoMarkProps {
  size?: MarkSize;
  className?: string;
}

const sizeMap = {
  md: {
    square: "size-[18px]",
    dot: "size-[6px]",
    wordmark: "text-[15px]",
    gap: "gap-2.5",
  },
  lg: {
    square: "size-[22px]",
    dot: "size-[8px]",
    wordmark: "text-[17px]",
    gap: "gap-3",
  },
  /** Mobile geometry that steps up to `lg` at the md breakpoint. */
  responsive: {
    square: "size-[18px] md:size-[22px]",
    dot: "size-[6px] md:size-[8px]",
    wordmark: "text-[15px] md:text-[17px]",
    gap: "gap-2.5 md:gap-3",
  },
} as const;

const markSizeMap = {
  sm: { square: "size-[16px]", dot: "size-[5px]" },
  md: { square: "size-[18px]", dot: "size-[6px]" },
  lg: { square: "size-[22px]", dot: "size-[8px]" },
  responsive: {
    square: "size-[18px] md:size-[22px]",
    dot: "size-[6px] md:size-[8px]",
  },
} as const;

/**
 * Logo mark only (the bordered square with a dot). No wordmark.
 * Used where the full Logo is too wide, e.g. the navigation rail.
 * Preserves the same hover treatment as Logo when wrapped in a `group`.
 */
export function LogoMark({ size = "md", className }: LogoMarkProps) {
  const s = markSizeMap[size];
  return (
    <span
      aria-hidden
      className={`border-foreground group-hover:bg-foreground inline-flex ${s.square} items-center justify-center border-[1.5px] transition-colors duration-200 ease-out-strong ${className ?? ""}`}
    >
      <span
        className={`bg-foreground group-hover:bg-background ${s.dot} transition-colors duration-200 ease-out-strong`}
      />
    </span>
  );
}

export function Logo({ asLink = true, size = "md", className }: LogoProps) {
  const s = sizeMap[size];

  const inner = (
    <span className={`group inline-flex items-center ${s.gap} ${className ?? ""}`}>
      <LogoMark size={size} />
      <span className={`font-display ${s.wordmark} font-semibold tracking-[-0.01em]`}>
        ClauseGuard
      </span>
    </span>
  );

  if (!asLink) return inner;

  return (
    <Link href="/" aria-label="ClauseGuard home">
      {inner}
    </Link>
  );
}