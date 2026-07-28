import Link from "next/link";
import { ErrorLayout, errorPrimaryClass } from "@/components/system/error-layout";
import { BackButton } from "@/components/system/back-button";

/**
 * Global 404. Rendered for any URL Next.js can't match, regardless of
 * auth state or route group.
 *
 * The number in the eyebrow is the HTTP status, not a catalogue index,
 * which is why it survives the v2.0 retirement of the editorial
 * numbering apparatus.
 */
export default function NotFound() {
  return (
    <ErrorLayout
      eyebrow="No. 404, not found"
      heading="This page isn't on the shelves."
      body="It may have been moved, or it never existed. Nothing you did caused this."
      actions={
        <>
          <Link href="/" className={errorPrimaryClass}>
            Return home
          </Link>
          <BackButton />
        </>
      }
    />
  );
}
