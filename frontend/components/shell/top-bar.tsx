import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AccountMenu } from "@/components/shell/account-menu";
import { TopBarTitle } from "@/components/shell/top-bar-title";
import { Logo } from "@/components/ui/logo";

/**
 * Top bar for the authenticated app shell.
 *
 * 64px, sticky, NO scroll-frost. The marketing nav frosts because there
 * is a hero behind it worth seeing through; here the surface behind is
 * the tool's own content and frosting would be theatrical.
 *
 * Mobile (< md) shows the logo and sits on --rail, since the rail is a
 * bottom bar there and the wordmark has nowhere else to live. Desktop
 * shows the page title on --background.
 *
 * Server Component: reads the session server-side so the avatar paints
 * with real data and no skeleton flash. Title and menu are client islands.
 */
export async function AppTopBar() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // If we render the top bar, the route group layout has already asserted
  // there's a session. But in case this ever renders without one (e.g. a
  // future public-but-in-app-chrome page), we render a safe fallback
  // instead of crashing.
  const user = session?.user;

  return (
    <header className="bg-sidebar border-border md:bg-background sticky top-0 z-20 h-14 border-b md:h-16">
      <div className="flex h-full items-center justify-between px-[18px] md:px-10">
        <div className="md:hidden">
          <Logo size="md" />
        </div>
        <div className="hidden md:block">
          <TopBarTitle />
        </div>

        {user ? (
          <AccountMenu name={user.name ?? ""} email={user.email} image={user.image ?? null} />
        ) : (
          <span />
        )}
      </div>
    </header>
  );
}
