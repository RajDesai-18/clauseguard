"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/logo";
import { useRail } from "@/components/shell/rail-context";
import { DashboardIcon, UploadIcon, SearchIcon, SettingsIcon } from "@/components/shell/rail-icons";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

/**
 * Left navigation rail for the authenticated app shell.
 *
 * Tablet+ (md): collapsible. Expanded is 212px per the v2 design;
 * collapsed stays 72px and shows centred marks only. Collapsed state
 * lives in RailContext, seeded from the `rail_collapsed` cookie by the
 * server layout so first paint matches with no width flicker, and is
 * shared with the global keyboard shortcuts.
 *
 * Mobile: fixed bottom bar, unaffected by collapse.
 *
 * Active state moved from a right-edge rule (v1) to a 2px left border
 * plus an --hi wash, per the design. No transform, no pulse.
 */

type IconComponent = (props: { className?: string }) => React.ReactElement;

interface NavItem {
  href: string;
  label: string;
  Icon: IconComponent;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", Icon: DashboardIcon },
  { href: "/upload", label: "Upload", Icon: UploadIcon },
  { href: "/search", label: "Search", Icon: SearchIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

export function AppRail() {
  const { collapsed, toggle } = useRail();

  return (
    <>
      <aside
        aria-label="Primary"
        data-collapsed={collapsed}
        className={`bg-sidebar border-sidebar-border sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] md:flex ${
          collapsed ? "w-[72px]" : "w-[212px]"
        }`}
      >
        <Link
          href="/dashboard"
          aria-label="ClauseGuard home"
          className={`group border-sidebar-border flex h-16 items-center border-b transition-[padding] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            collapsed ? "justify-center px-0" : "gap-[11px] px-5"
          }`}
        >
          <LogoMark size="md" />
          {!collapsed && (
            <span className="font-display text-foreground font-semibold tracking-[-0.01em] whitespace-nowrap">
              ClauseGuard
            </span>
          )}
        </Link>

        <nav className="flex flex-col items-stretch gap-0.5 py-[18px]">
          {NAV_ITEMS.map((item) => (
            <RailLink key={item.href} {...item} collapsed={collapsed} />
          ))}
        </nav>

        {/* Pointer-only convenience: the dead space below the nav toggles
            the rail. aria-hidden + tabIndex -1 because the Collapse button
            below is the accessible affordance; exposing a large unlabeled
            region to assistive tech would be noise, not help. */}
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          onClick={toggle}
          className="flex-1 cursor-pointer select-none"
        />

        <div className="border-sidebar-border border-t">
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className={`text-fg-3 hover:text-foreground focus-visible:ring-ring flex h-[52px] w-full items-center transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:ring-2 focus-visible:-outline-offset-2 focus-visible:outline-none ${
              collapsed ? "justify-center" : "gap-[13px] px-[22px]"
            }`}
          >
            <span aria-hidden className="font-mono text-[0.75rem] leading-none font-medium">
              {collapsed ? (
                <PanelLeftOpen className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
              ) : (
                <PanelLeftClose className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
              )}
            </span>
            {!collapsed && (
              <span className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase">
                Collapse
              </span>
            )}
          </button>
        </div>
      </aside>

      <nav
        aria-label="Primary"
        className="bg-sidebar border-sidebar-border fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t md:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <BottomBarLink key={item.href} {...item} />
        ))}
      </nav>
    </>
  );
}

function useIsActive(href: string) {
  const pathname = usePathname();
  return pathname === href || pathname.startsWith(`${href}/`);
}

function RailLink({ href, label, Icon, collapsed }: NavItem & { collapsed: boolean }) {
  const isActive = useIsActive(href);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={`flex h-[42px] items-center border-l-2 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        collapsed ? "justify-center" : "gap-[13px] px-[18px]"
      } ${
        isActive
          ? "border-l-foreground bg-mark text-foreground"
          : "text-fg-3 hover:bg-hi hover:text-foreground border-l-transparent"
      }`}
    >
      <Icon className="size-4" />
      {!collapsed && (
        <span className="font-mono text-[0.725rem] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase">
          {label}
        </span>
      )}
    </Link>
  );
}

function BottomBarLink({ href, label, Icon }: NavItem) {
  const isActive = useIsActive(href);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`ease-out-strong flex h-16.5 flex-1 flex-col items-center justify-center gap-2 border-t-2 transition-colors duration-150 ${
        isActive ? "border-t-foreground text-foreground" : "text-fg-3 border-t-transparent"
      }`}
    >
      <Icon className="size-6" />
      <span className="font-mono text-[0.5rem] leading-none font-medium tracking-[0.14em] uppercase">
        {label}
      </span>
    </Link>
  );
}
