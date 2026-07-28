"use client";

import { useEffect } from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Last-resort boundary. Fires when an error breaks the root layout
 * itself. Bypasses that layout entirely, so <html>, <body>, and the
 * background are recreated here with inline styles.
 *
 * Token fallbacks match the v2.0 Manila ramp. Copy is deliberately
 * barer than app/error.tsx: if we got here, the app is in a worse state
 * and we shouldn't promise much.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Global error (root layout failed):", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "var(--background, #f8f4ea)",
          color: "var(--foreground, #141613)",
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          alignItems: "center",
          padding: "2rem",
        }}
      >
        <div style={{ maxWidth: "640px" }}>
          <p
            style={{
              fontFamily: "monospace",
              fontSize: "10px",
              textTransform: "uppercase",
              letterSpacing: "0.24em",
              opacity: 0.5,
              margin: 0,
            }}
          >
            No. 500, critical filing error
          </p>

          <h1
            style={{
              fontSize: "clamp(40px, 9vw, 84px)",
              lineHeight: 0.98,
              letterSpacing: "-0.035em",
              fontWeight: 500,
              margin: "1.75rem 0 0 0",
            }}
          >
            The system is down.
          </h1>

          <p
            style={{
              marginTop: "1.5rem",
              maxWidth: "520px",
              fontSize: "17px",
              lineHeight: 1.6,
              fontWeight: 300,
              opacity: 0.7,
            }}
          >
            Something broke at the foundation. Please try again, or come back in a few minutes.
          </p>

          {error.digest && (
            <p
              style={{
                marginTop: "1.75rem",
                fontFamily: "monospace",
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "0.16em",
                opacity: 0.4,
              }}
            >
              Reference {error.digest}
            </p>
          )}

          <div style={{ marginTop: "2.5rem" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                background: "var(--foreground, #141613)",
                color: "var(--background, #f8f4ea)",
                border: "none",
                borderRadius: "2px",
                padding: "1rem 1.5rem",
                fontFamily: "inherit",
                fontSize: "15px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
