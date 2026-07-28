import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "ghost";

type CTAButtonProps = {
  variant?: Variant;
  href: string;
  children: React.ReactNode;
  withArrow?: boolean;
} & Omit<ComponentProps<typeof Link>, "href" | "children">;

/**
 * Primary and secondary CTA styles used across the marketing site.
 *
 * - primary: filled inverted ink.
 * - ghost: bordered button (v1 was an underlined text link).
 *
 * No transforms on hover or press. Per MASTER.md v2.0, elements change
 * colour and border, never position. The v1 scale-up and press-compress
 * were removed for that reason.
 */
export function CTAButton({
  variant = "primary",
  href,
  children,
  withArrow = false,
  className = "",
  ...rest
}: CTAButtonProps) {
  const base =
    "group inline-flex items-center justify-center gap-2 rounded-[2px] text-ui font-medium transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]";

  const variants: Record<Variant, string> = {
    primary: "bg-foreground text-background hover:bg-foreground/90 px-7 py-[17px]",
    ghost:
      "border-edge text-fg-2 hover:border-foreground/50 hover:text-foreground border px-6 py-[17px]",
  };

  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`} {...rest}>
      <span>{children}</span>
      {withArrow && <span aria-hidden>&rarr;</span>}
    </Link>
  );
}