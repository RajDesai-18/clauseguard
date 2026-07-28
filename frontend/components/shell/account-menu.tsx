"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AccountMenuProps {
  name: string;
  email: string;
  image: string | null;
}

export function AccountMenu({ name, email, image }: AccountMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();

  const initials = getInitials(name || email);

  const handleSignOut = () => {
    startSignOut(async () => {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    });
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${name || email}`}
        className="bg-foreground text-background hover:bg-foreground/90 focus-visible:ring-edge focus-visible:ring-offset-background data-[state=open]:bg-foreground/90 relative flex size-[30px] items-center justify-center overflow-hidden rounded-[2px] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        {image ? (
          // Using <img> rather than next/image: avatars are tiny (30px),
          // come from an external host (Google), and the overhead of the
          // next/image loader outweighs the benefit at this size.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-full object-cover" />
        ) : (
          <span className="font-mono text-[0.75rem] leading-none font-medium">{initials}</span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="border-border bg-popover shadow-float-sm w-[240px] rounded-[2px] border p-0"
      >
        <div className="px-4 pt-4 pb-3">
          <p className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
            Signed in as
          </p>
          <p className="font-display text-foreground mt-2 text-[0.875rem] font-medium">{name}</p>
          <p className="text-fg-3 mt-0.5 truncate text-[0.875rem] font-light">{email}</p>
        </div>

        <DropdownMenuSeparator className="bg-border mx-0 my-0 h-px" />

        <div className="p-1">
          <DropdownMenuItem asChild>
            <Link
              href="/settings"
              className="text-fg-2 focus:bg-hi focus:text-foreground cursor-pointer rounded-[2px] px-3 py-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Settings
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            disabled={isSigningOut}
            onSelect={(e) => {
              // Prevent the menu from auto-closing so the user sees the
              // transition state. signOut() finishes + router.push() runs,
              // then the page navigates away naturally.
              e.preventDefault();
              handleSignOut();
            }}
            className="text-fg-2 focus:bg-destructive/10 focus:text-destructive-ink cursor-pointer rounded-[2px] px-3 py-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[disabled]:pointer-events-none data-[disabled]:opacity-60"
          >
            {isSigningOut ? "Signing out..." : "Sign out"}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function getInitials(source: string): string {
  const trimmed = source.trim();
  if (!trimmed) return "?";

  // Full name: use first letter of first word + first letter of last word.
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  // Email fallback: take first two letters of the local part.
  const localPart = trimmed.split("@")[0];
  return localPart.slice(0, 2).toUpperCase();
}
