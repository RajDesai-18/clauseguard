"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ApiKeysSection } from "@/components/settings/api-keys-section";
import { authClient } from "@/lib/auth-client";

interface Props {
  initialName: string;
  email: string;
  image: string | null;
}

export function SettingsView({ initialName, email, image }: Props) {
  return (
    <div className="max-w-[1080px]">
      <header>
        <h1 className="font-display text-[1.875rem] leading-tight font-medium tracking-[-0.03em] md:text-[2.375rem] md:leading-[1.08]">
          Settings
        </h1>
        <p className="text-fg-2 mt-2 text-[0.9375rem] leading-[1.6] font-light md:text-[1rem]">
          Your account, your keys, your data.
        </p>
      </header>

      <div className="mt-10">
        <ProfileSection initialName={initialName} email={email} image={image} />
        <SecuritySection />
        <ApiKeysSection />
        <AppearanceSection />
        <DangerZoneSection />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

function ProfileSection({ initialName, email, image }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const trimmed = name.trim();
  const dirty = trimmed.length > 0 && trimmed !== initialName;
  const initials = getInitials(initialName || email);

  const handleSave = async () => {
    if (!dirty) return;
    setIsSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await authClient.updateUser({ name: trimmed });
      // Better Auth's client returns { data, error } rather than throwing.
      if (res && "error" in res && res.error) {
        throw new Error(res.error.message ?? "Couldn't update your name.");
      }
      setSaved(true);
      // Re-run server components so the top-bar avatar/name pick up the change.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update your name.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsSection label="Profile" description="How you appear across ClauseGuard.">
      <div className="mb-9 flex items-center gap-5">
        <div className="bg-foreground text-background relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xs">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-full object-cover" />
          ) : (
            <span className="font-mono text-[1.25rem] leading-none font-medium uppercase">
              {initials}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-foreground truncate text-[0.9375rem] leading-none font-medium">
            {initialName || "—"}
          </p>
          <p className="text-fg-3 mt-2 truncate text-[0.875rem] leading-none font-light">{email}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 flex-1">
          <label
            htmlFor="display-name"
            className="text-fg-3 mb-3 block font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase"
          >
            Display name
          </label>
          <input
            id="display-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
              setError(null);
            }}
            maxLength={80}
            className="border-border focus:border-foreground text-foreground w-full border-0 border-b bg-transparent py-2.5 text-[1rem] leading-[1.3] transition-colors duration-150 outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={!dirty || isSaving}
          className="bg-foreground text-background shrink-0 rounded-[2px] px-5 py-3.5 text-[0.8125rem] leading-none font-medium transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
        >
          {isSaving ? "Saving…" : "Save"}
        </button>
      </div>

      {error && <p className="text-destructive-ink mt-3 text-[0.875rem] font-light">{error}</p>}
      {saved && !error && (
        <p className="text-fg-3 mt-3 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
          Saved
        </p>
      )}

      <div className="mt-8">
        <p className="text-fg-3 mb-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
          Email
        </p>
        <p className="border-line-2 text-fg-2 border-b py-2.5 text-[1rem] leading-[1.3] font-light">
          {email}
        </p>
        <p className="text-fg-4 mt-2.5 font-mono text-[0.625rem] leading-[1.6] tracking-[0.12em] uppercase">
          Email is tied to your sign-in and can&rsquo;t be changed here
        </p>
      </div>
    </SettingsSection>
  );
}

// ---------------------------------------------------------------------------
// Security
// ---------------------------------------------------------------------------

const PASSWORD_MIN_LENGTH = 8;

function SecuritySection() {
  const [providers, setProviders] = useState<string[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await authClient.listAccounts();
      setProviders(extractProviders(res));
      setLoadError(null);
    } catch {
      setProviders([]);
      setLoadError("Couldn't load your sign-in methods.");
    }
  }, []);

  // Inline loader with a cancellation guard rather than calling refresh()
  // from the effect. Same pattern as api-keys-section: keeps setState out
  // of the effect body's dependency chain and avoids writing to state after
  // unmount. `refresh` stays for the onChanged callbacks below.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await authClient.listAccounts();
        if (cancelled) return;
        setProviders(extractProviders(res));
        setLoadError(null);
      } catch {
        if (cancelled) return;
        setProviders([]);
        setLoadError("Couldn't load your sign-in methods.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const hasPassword = providers?.includes("credential") ?? false;
  const googleConnected = providers?.includes("google") ?? false;
  // Google may only be disconnected if there's another way to sign in.
  // Google is the only social provider, so that "other way" is a password.
  const canDisconnectGoogle = hasPassword;

  return (
    <SettingsSection label="Security" description="How you access your account.">
      {providers === null ? (
        <p className="text-fg-3 animate-pulse font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
          Loading
        </p>
      ) : loadError ? (
        <p className="text-destructive-ink text-[0.875rem] font-light">{loadError}</p>
      ) : (
        <>
          <PasswordCard hasPassword={hasPassword} onChanged={refresh} />
          <ConnectedAccounts
            googleConnected={googleConnected}
            canDisconnect={canDisconnectGoogle}
            onChanged={refresh}
          />
        </>
      )}
    </SettingsSection>
  );
}

export function PasswordCard({
  hasPassword,
  onChanged,
}: {
  hasPassword: boolean;
  onChanged: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [revokeOthers, setRevokeOthers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Google-only accounts have no password yet. Offer to set a first
  // password via the server route, which links a credential account.
  // Once set, listAccounts refetches and this card switches to the
  // change-password form below.
  if (!hasPassword) {
    return <SetPasswordForm onChanged={onChanged} />;
  }

  const valid = next.length >= PASSWORD_MIN_LENGTH && next === confirm && current.length > 0;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const res = await authClient.changePassword({
        currentPassword: current,
        newPassword: next,
        revokeOtherSessions: revokeOthers,
      });
      if (res && "error" in res && res.error) {
        throw new Error(res.error.message ?? "Couldn't update your password.");
      }
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update your password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="text-foreground text-[0.9375rem] leading-none font-medium">Change password</p>
      <p className="text-fg-3 mt-2.5 text-[0.875rem] leading-none font-light">
        Update the password you use to sign in.
      </p>

      <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field
          id="current-password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={setCurrent}
        />
        <Field
          id="new-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(v) => {
            setNext(v);
            setDone(false);
            setError(null);
          }}
        />
        <Field
          id="confirm-password"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
        />
      </div>

      {next.length > 0 && next.length < PASSWORD_MIN_LENGTH && (
        <p className="text-fg-3 mt-3 text-[0.875rem] font-light">
          Use at least {PASSWORD_MIN_LENGTH} characters.
        </p>
      )}
      {confirm.length > 0 && next !== confirm && (
        <p className="text-fg-3 mt-3 text-[0.875rem] font-light">Passwords don&rsquo;t match.</p>
      )}

      <label className="mt-6 flex w-fit cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={revokeOthers}
          onChange={(e) => setRevokeOthers(e.target.checked)}
          className="accent-foreground size-3.5 rounded-none"
        />
        <span className="text-fg-2 text-[0.875rem] font-light">Sign out other devices</span>
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={submit}
          disabled={!valid || busy}
          className="bg-foreground text-background rounded-[2px] px-5 py-3.5 text-[0.8125rem] leading-none font-medium transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
        >
          {busy ? "Saving…" : "Update password"}
        </button>
        {done && !error && (
          <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
            Saved
          </span>
        )}
      </div>

      {error && <p className="text-destructive-ink mt-3 text-[0.875rem] font-light">{error}</p>}
    </div>
  );
}

function SetPasswordForm({ onChanged }: { onChanged: () => void }) {
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const valid = next.length >= PASSWORD_MIN_LENGTH && next === confirm;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const res = await fetch("/api/account/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: next }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(body?.error?.message ?? "Couldn't set your password.");
      }
      // Success: refetch accounts. The credential now exists, so the
      // parent flips this card to the change-password form.
      setDone(true);
      setNext("");
      setConfirm("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't set your password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="text-foreground text-[0.9375rem] leading-none font-medium">Set a password</p>
      <p className="text-fg-3 mt-2.5 max-w-[52ch] text-[0.875rem] leading-[1.6] font-light">
        You signed in with Google. Add a password to also sign in with your email.
      </p>

      <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field
          id="set-new-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(v) => {
            setNext(v);
            setDone(false);
            setError(null);
          }}
        />
        <Field
          id="set-confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(v) => {
            setConfirm(v);
            setDone(false);
            setError(null);
          }}
        />
      </div>

      {next.length > 0 && next.length < PASSWORD_MIN_LENGTH && (
        <p className="text-fg-3 mt-3 text-[0.875rem] font-light">
          Use at least {PASSWORD_MIN_LENGTH} characters.
        </p>
      )}
      {confirm.length > 0 && next !== confirm && (
        <p className="text-fg-3 mt-3 text-[0.875rem] font-light">Passwords don&rsquo;t match.</p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={submit}
          disabled={!valid || busy}
          className="bg-foreground text-background rounded-[2px] px-5 py-3.5 text-[0.8125rem] leading-none font-medium transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
        >
          {busy ? "Saving…" : "Set password"}
        </button>
        {done && !error && (
          <span className="text-fg-3 font-mono text-[0.625rem] leading-none tracking-[0.16em] uppercase">
            Saved
          </span>
        )}
      </div>

      {error && <p className="text-destructive-ink mt-3 text-[0.875rem] font-light">{error}</p>}
    </div>
  );
}

export function ConnectedAccounts({
  googleConnected,
  canDisconnect,
  onChanged,
}: {
  googleConnected: boolean;
  canDisconnect: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    setBusy(true);
    setError(null);
    try {
      // Full OAuth redirect to Google; returns to /settings, where the
      // accounts list refetches on mount and shows the new link.
      await authClient.linkSocial({ provider: "google", callbackURL: "/settings" });
    } catch {
      setError("Couldn't start the Google connection.");
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.unlinkAccount({ providerId: "google" });
      if (res && "error" in res && res.error) {
        throw new Error(res.error.message ?? "Couldn't disconnect Google.");
      }
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't disconnect Google.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-border mt-9 border-t pt-8">
      <p className="text-fg-3 mb-4 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
        Connected accounts
      </p>

      <div className="border-border flex items-center justify-between gap-4 rounded-[2px] border px-5 py-4">
        <div className="min-w-0">
          <p className="text-foreground text-[0.9375rem] leading-none font-medium">Google</p>
          <p className="text-fg-3 mt-2 text-[0.875rem] leading-none font-light">
            {googleConnected ? "Connected" : "Not connected"}
          </p>
        </div>

        {googleConnected ? (
          <button
            type="button"
            onClick={disconnect}
            disabled={busy || !canDisconnect}
            title={canDisconnect ? undefined : "Set a password first so you don't lose access."}
            className="border-edge text-fg-2 hover:border-foreground/50 hover:text-foreground shrink-0 rounded-[2px] border px-4 py-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Disconnect
          </button>
        ) : (
          <button
            type="button"
            onClick={connect}
            disabled={busy}
            className="bg-foreground text-background shrink-0 rounded-[2px] px-4 py-3 text-[0.8125rem] leading-none font-medium transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
          >
            Connect
          </button>
        )}
      </div>

      {googleConnected && !canDisconnect && (
        <p className="text-fg-4 mt-3 max-w-[52ch] text-[0.8125rem] leading-[1.6] font-light">
          Google is currently your only way to sign in, so it can&rsquo;t be disconnected. Once
          password sign-in is available, you&rsquo;ll be able to remove it.
        </p>
      )}
      {error && <p className="text-destructive-ink mt-3 text-[0.875rem] font-light">{error}</p>}
    </div>
  );
}

// Accepts any of Better Auth's listAccounts return shapes and extracts
// provider ids. Confirmed shape here is { data: [{ providerId }] }, but
// this stays robust across versions that return a bare array or `provider`.
export function extractProviders(result: unknown): string[] {
  const rows = Array.isArray(result) ? result : ((result as { data?: unknown })?.data ?? []);
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      const r = row as { provider?: string; providerId?: string };
      return r.providerId ?? r.provider ?? "";
    })
    .filter(Boolean);
}

function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="text-fg-3 mb-3 block font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className={`border-border focus:border-foreground text-foreground w-full border-0 border-b bg-transparent py-2.5 text-[1rem] leading-[1.3] transition-colors duration-150 outline-none ${
          type === "password" ? "tracking-[0.14em]" : ""
        }`}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Appearance
// ---------------------------------------------------------------------------

const THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  // next-themes resolves from localStorage, so `theme` is undefined on the
  // server and populated on the client. Rendering the selected state before
  // hydration completes produces an aria-checked mismatch. useSyncExternalStore
  // gives us "have we hydrated yet" with a server snapshot of false and a
  // client snapshot of true, with no effect and no setState.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  return (
    <SettingsSection
      label="Appearance"
      description="Bond-paper light or its charcoal reverse. System follows your device."
    >
      <p className="text-fg-3 mb-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em] uppercase">
        Theme
      </p>
      <div
        role="radiogroup"
        aria-label="Theme"
        className="border-border inline-flex rounded-[2px] border p-1"
      >
        {THEME_OPTIONS.map((option) => {
          const active = mounted && theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(option.value)}
              className={`rounded-[2px] px-4 py-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 ${
                active
                  ? "bg-foreground text-background"
                  : "text-fg-3 hover:text-foreground hover:bg-hi"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </SettingsSection>
  );
}

// ---------------------------------------------------------------------------
// Danger zone
// ---------------------------------------------------------------------------

function DangerZoneSection() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      // If sign-out fails the session is still valid; let the user retry.
      setSigningOut(false);
    }
  };

  return (
    <SettingsSection label="Account" description="Session and account controls.">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-foreground text-[0.9375rem] leading-none font-medium">Sign out</p>
          <p className="text-fg-3 mt-2.5 text-[0.875rem] leading-none font-light">
            End your session on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="border-edge text-fg-2 hover:border-foreground/50 hover:text-foreground shrink-0 rounded-[2px] border px-4 py-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 disabled:opacity-40"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>

      <DeleteAccount />
    </SettingsSection>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDelete = confirmText === "DELETE";

  const reset = () => {
    setConfirming(false);
    setConfirmText("");
    setError(null);
  };

  const submit = async () => {
    if (!canDelete) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(body?.error?.message ?? "Couldn't delete your account.");
      }
      // Account and session are gone. Send them to login; refresh clears any
      // cached server-rendered state tied to the now-deleted session.
      router.push("/login");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete your account.");
      setBusy(false);
    }
  };

  return (
    <div className="border-destructive/30 mt-8 border-t pt-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-foreground text-[0.9375rem] leading-none font-medium">
            Delete account
          </p>
          <p className="text-fg-3 mt-2.5 max-w-[52ch] text-[0.875rem] leading-[1.6] font-light">
            Permanently removes your account and every contract, clause, and file. This cannot be
            undone.
          </p>
        </div>
        {!confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="border-destructive/40 text-destructive-ink hover:bg-destructive/10 shrink-0 rounded-[2px] border px-4 py-2.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150"
          >
            Delete
          </button>
        )}
      </div>

      {confirming && (
        <div className="border-destructive/30 bg-destructive/5 mt-5 rounded-[2px] border p-5">
          <label
            htmlFor="delete-confirm"
            className="text-foreground block text-[0.875rem] leading-[1.6] font-light"
          >
            Type{" "}
            <span className="text-destructive-ink font-mono font-medium tracking-[0.1em]">
              DELETE
            </span>{" "}
            to confirm. This permanently removes your account and all data.
          </label>
          <input
            id="delete-confirm"
            type="text"
            value={confirmText}
            autoComplete="off"
            autoFocus
            onChange={(e) => {
              setConfirmText(e.target.value);
              setError(null);
            }}
            className="border-border focus:border-destructive text-foreground mt-4 w-full border-0 border-b bg-transparent py-2.5 font-mono text-[0.9375rem] leading-[1.3] tracking-[0.1em] transition-colors duration-150 outline-none"
          />
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={submit}
              disabled={!canDelete || busy}
              className="bg-destructive rounded-[2px] px-5 py-3.5 text-[0.8125rem] leading-none font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
            >
              {busy ? "Deleting…" : "Delete my account"}
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={busy}
              className="text-fg-3 hover:text-foreground font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase transition-colors duration-150 disabled:opacity-40"
            >
              Cancel
            </button>
          </div>
          {error && <p className="text-destructive-ink mt-4 text-[0.875rem] font-light">{error}</p>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

function SettingsSection({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-border grid grid-cols-1 gap-6 border-t py-9 md:grid-cols-[190px_1fr] md:gap-12 md:py-11">
      <div>
        <h2 className="text-fg-3 font-mono text-[0.625rem] leading-[1.6] font-medium tracking-[0.2em] uppercase">
          {label}
        </h2>
        {description && (
          <p className="text-fg-4 mt-3 max-w-[34ch] text-[0.8125rem] leading-[1.6] font-light">
            {description}
          </p>
        )}
      </div>
      <div className="max-w-[600px]">{children}</div>
    </section>
  );
}

function getInitials(source: string): string {
  const trimmed = source.trim();
  if (!trimmed) return "?";
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }
  const localPart = trimmed.split("@")[0];
  return localPart.slice(0, 2).toUpperCase();
}
