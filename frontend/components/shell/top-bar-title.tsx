"use client";

import { usePathname } from "next/navigation";

export function TopBarTitle() {
  const pathname = usePathname();
  const title = titleFromPath(pathname);

  return (
    <h1 className="font-display text-foreground text-[1.0625rem] leading-none font-medium tracking-[-0.015em]">
      {title}
    </h1>
  );
}

function titleFromPath(pathname: string): string {
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname === "/upload") return "Upload";
  if (pathname === "/search") return "Search";
  if (pathname === "/settings") return "Settings";
  if (pathname.startsWith("/contract/")) return "Contract";
  return "ClauseGuard";
}
