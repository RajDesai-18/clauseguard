/**
 * Rail icons: 13px geometric marks drawn to match the v2 design.
 *
 * Deliberately not lucide. At 13px lucide's rounded 1.5px strokes read
 * as soft; these are square-capped and built from primitives, which
 * sits with the document register. They inherit currentColor so the
 * rail's active/inactive colour rules apply without extra plumbing.
 */

type IconProps = { className?: string };

const BASE = "shrink-0";

export function DashboardIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 13 13" className={`${BASE} ${className}`} aria-hidden focusable="false">
      <rect x="0" y="0" width="5.5" height="5.5" fill="currentColor" />
      <rect x="7.5" y="0" width="5.5" height="5.5" fill="currentColor" />
      <rect x="0" y="7.5" width="5.5" height="5.5" fill="currentColor" />
      <rect x="7.5" y="7.5" width="5.5" height="5.5" fill="currentColor" />
    </svg>
  );
}

export function UploadIcon({ className = "" }: IconProps) {
  return (
    <svg
      viewBox="0 0 13 13"
      className={`${BASE} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden
      focusable="false"
    >
      <path d="M2.3 6.6 L6.5 2.4 L10.7 6.6" />
      <path d="M0.9 11.4 L12.1 11.4" />
    </svg>
  );
}

export function SearchIcon({ className = "" }: IconProps) {
  return (
    <svg
      viewBox="0 0 13 13"
      className={`${BASE} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
      focusable="false"
    >
      <circle cx="5" cy="5" r="3.6" />
      <path d="M8.3 8.3 L12 12" />
    </svg>
  );
}

export function SettingsIcon({ className = "" }: IconProps) {
  return (
    <svg
      viewBox="0 0 13 13"
      className={`${BASE} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
      focusable="false"
    >
      <path d="M6.5 1 L12 6.5 L6.5 12 L1 6.5 Z" />
    </svg>
  );
}
