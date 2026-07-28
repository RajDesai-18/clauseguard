import Link from "next/link";
import { Logo } from "@/components/ui/logo";

/**
 * Marketing site top navigation.
 *
 * Server Component: no client state. The v1 implementation carried a
 * scroll listener (to frost the background) and hamburger state (for a
 * full-screen drawer). The v2 design frosts constantly and drops the
 * mobile menu, so both hooks are gone.
 *
 * Mobile is intentionally logo + Sign in only. All three nav links are
 * same-page scroll anchors, reachable by scrolling.
 *
 * The flex row has exactly TWO children so justify-between puts the
 * logo left and the nav right. Do not add a third.
 */
export function SiteNav() {
  return (
    <header className="border-border bg-background/90 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-15 w-full max-w-350 items-center justify-between px-5 md:h-19 md:px-10 lg:px-14 xl:px-18">
        <Logo size="responsive" />

        <nav className="flex items-center gap-6 md:gap-10">
          <NavLink href="#product">Product</NavLink>
          <NavLink href="#how">How it works</NavLink>
          <NavLink href="#engineering">Engineering</NavLink>

          <Link
            href="/login"
            className="border-edge text-ui-xs text-foreground hover:border-foreground/60 hover:bg-hi ease-out-strong rounded-xs border px-3.5 py-2.5 font-medium transition-colors duration-200 md:px-5 md:py-3 md:text-[0.875rem]"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-ui text-fg-2 hover:text-foreground ease-out-strong hidden transition-colors duration-200 md:inline"
    >
      {children}
    </Link>
  );
}
