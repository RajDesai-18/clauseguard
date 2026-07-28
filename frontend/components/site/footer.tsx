import Link from "next/link";
import { Logo } from "@/components/ui/logo";

const PRODUCT_LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#product", label: "Sample analysis" },
  { href: "https://github.com/RajDesai-18/clauseguard/releases", label: "Changelog" },
] as const;

const STACK = ["FastAPI · Celery", "Postgres + pgvector", "Next.js 16 · React 19"] as const;

/**
 * Marketing site footer. Sits on --rail so it recedes from the page.
 *
 * v1's editorial apparatus (the pull quote, "Vol. 1 / Issue 4", the
 * typeface colophon) is retired per MASTER.md v2.0. v1 also linked to
 * five routes that do not exist; only real destinations remain.
 */
export function SiteFooter() {
  return (
    <footer className="border-border bg-sidebar border-t">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-12 pb-10 md:px-10 md:pt-16 md:pb-14 lg:px-14 xl:px-18">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr] md:gap-16">
          <div>
            <Logo size="md" />
            <p className="text-fg-3 mt-5 max-w-[400px] text-[0.875rem] leading-[1.7] font-light">
              ClauseGuard is a tool, not a lawyer. Its analysis helps you understand contracts
              faster, not replace legal advice.
            </p>
          </div>

          <div>
            <p className="text-fg-3 mb-5 font-mono text-[0.625rem] leading-none tracking-[0.2em] uppercase">
              Product
            </p>
            <ul className="flex flex-col gap-3">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-fg-2 hover:text-foreground text-[0.9375rem] leading-none font-light transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-fg-3 mb-5 font-mono text-[0.625rem] leading-none tracking-[0.2em] uppercase">
              Stack
            </p>
            <ul className="text-fg-3 flex flex-col gap-3 text-[0.9375rem] leading-none font-light">
              {STACK.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-fg-3 mt-10 font-mono text-[0.625rem] leading-none tracking-[0.18em] uppercase md:mt-[52px]">
          clauseguard.dev
        </p>
      </div>
    </footer>
  );
}
