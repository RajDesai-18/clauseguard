import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { AppRail } from "@/components/shell/rail";
import { AppTopBar } from "@/components/shell/top-bar";
import { RailProvider } from "@/components/shell/rail-context";
import { KeyboardShortcuts } from "@/components/shell/keyboard-shortcuts";

export const metadata: Metadata = {
  title: {
    default: "ClauseGuard",
    template: "%s · ClauseGuard",
  },
};

/**
 * Layout for authenticated app routes.
 *
 * Composes the persistent shell: left rail (or bottom bar on mobile)
 * and the top bar. Content area uses tighter padding than marketing
 * pages since there's no editorial scroll rhythm to preserve.
 *
 * The bond paper texture and html/body wrapper come from the root
 * layout - this layout only adds the rail/top-bar/main composition.
 *
 * Auth gate: the layout is async and reads the session server-side.
 * If there is no session, we redirect to /login with a callbackUrl so
 * the user lands back here after signing in. Children below are only
 * rendered when a session exists, so every route under (app) is
 * implicitly protected without per-page checks.
 *
 * The rail's collapsed state is read from the rail_collapsed cookie and
 * passed down, so the server-rendered rail paints at the correct width
 * on first load with no client-side correction flicker.
 *
 * Note: top-bar reads the session independently for the avatar dropdown.
 * Better Auth caches the lookup within a request, so the second read is
 * effectively free; not worth coupling layout and top-bar via props.
 */
export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    // We can't read the current pathname server-side here (layouts don't
    // receive it as a prop). The login page lands users on /dashboard by
    // default when no callbackUrl is provided, which is the right
    // fallback for the common case of "I tried to look at the app while
    // logged out."
    redirect("/login?callbackUrl=/dashboard");
  }

  const cookieStore = await cookies();
  const railCollapsed = cookieStore.get("rail_collapsed")?.value === "1";

  return (
    <RailProvider defaultCollapsed={railCollapsed}>
      <KeyboardShortcuts />
      <div className="flex min-h-screen">
        <AppRail />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppTopBar />
          <main className="flex-1 px-[18px] pt-[26px] pb-[104px] md:px-10 md:pt-11 md:pb-[60px]">
            <div className="mx-auto w-full max-w-[1280px]">{children}</div>
          </main>
        </div>
      </div>
    </RailProvider>
  );
}
