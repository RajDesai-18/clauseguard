import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import Link from "next/link";

interface AuthCardProps {
  heading: ReactNode;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ heading, subtitle, children, footer }: AuthCardProps) {
  return (
    <section className="bg-wash-center flex min-h-screen flex-col items-center justify-center gap-6 px-5 py-16 md:py-24">
      <div className="bg-card border-border shadow-float w-full max-w-[452px] rounded-[2px] border px-7 py-10 md:px-11 md:pt-[46px] md:pb-[42px]">
        <Link href="/" aria-label="ClauseGuard home" className="group inline-flex">
          <LogoMark size="lg" />
        </Link>

        <h1 className="font-display text-foreground mt-7 text-[1.75rem] leading-[1.1] font-medium tracking-[-0.028em] md:text-[2rem]">
          {heading}
        </h1>
        <p className="text-fg-2 mt-2.5 text-[0.9375rem] leading-[1.6] font-light">{subtitle}</p>

        <div className="mt-9">{children}</div>
      </div>

      {footer && (
        <p className="text-fg-3 flex flex-wrap items-center justify-center gap-2.5 text-[0.875rem] font-light">
          {footer}
        </p>
      )}
    </section>
  );
}
