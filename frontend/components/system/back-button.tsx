"use client";

import { useRouter } from "next/navigation";

const defaultClass =
  "text-fg-2 border-edge hover:border-foreground hover:text-foreground border-b pb-1 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150";

export function BackButton({ className }: { className?: string }) {
  const router = useRouter();

  return (
    <button type="button" onClick={() => router.back()} className={className ?? defaultClass}>
      Go back
    </button>
  );
}
