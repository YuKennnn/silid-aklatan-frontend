"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  DEFAULT_BORROW_DAYS,
  MAX_HELD_BOOKS,
  OPEN_LIBRARY_BASE_URL,
  PICKUP_WINDOW_DAYS,
} from "@/lib/constants";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import { getSupabaseClient } from "@/lib/supabase";

interface SignInViewProps {
  notice?: string | null;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3a7.17 7.17 0 0 1-10.67-3.77H1.37v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.38 14.32a7.2 7.2 0 0 1 0-4.64V6.59H1.37a12 12 0 0 0 0 10.82l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.37 6.59l4.01 3.09A7.17 7.17 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export function SignInView({ notice }: SignInViewProps) {
  const env = getPublicEnv();
  const configured = isSupabaseConfigured();

  const [googleBusy, setGoogleBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(notice ?? null);

  // Dev-only demo login state (never rendered when NEXT_PUBLIC_ENABLE_DEMO_LOGIN !== "true").
  const [demoEmail, setDemoEmail] = useState("");
  const [demoPassword, setDemoPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  async function handleGoogleSignIn() {
    if (!configured) {
      setAuthError(
        "Supabase publishable key is not configured yet. Add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
      );
      return;
    }
    setAuthError(null);
    setGoogleBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            hd: "dnsc.edu.ph",
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setAuthError(error.message);
        setGoogleBusy(false);
      }
    } catch {
      setAuthError("Unable to start Google sign-in. Check your connection and try again.");
      setGoogleBusy(false);
    }
  }

  async function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured) {
      setAuthError("Configure NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local first.");
      return;
    }
    if (!demoEmail.trim() || !demoPassword) {
      setAuthError("Enter both demo email and password.");
      return;
    }

    setAuthError(null);
    setDemoBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: demoEmail.trim(),
        password: demoPassword,
      });
      if (error) {
        setAuthError(error.message);
      }
    } catch {
      setAuthError("Unable to sign in with the demo account right now.");
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)]">
      <ColdStartBanner />
      <main className="grid flex-1 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        {/* Left Archival Pine Panel */}
        <section className="forest-canvas flex flex-col justify-between px-7 py-8 text-[var(--shell-ink)] sm:px-10 md:py-12 lg:px-16 lg:py-14">
          <div className="flex items-center gap-3">
            <BrandMark className="h-8 w-8 text-[var(--shell-ink)]" />
          </div>

          <div className="my-10 md:my-0">
            <h1 className="max-w-md font-serif text-[clamp(2.75rem,4.8vw,4.25rem)] leading-[1.03] font-semibold tracking-[-0.025em] text-[var(--shell-ink)]">
              Silid Aklatan
            </h1>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-[var(--shell-muted)]">
              Davao del Norte State College Learning Resource Center.
            </p>
          </div>

          <dl className="flex flex-wrap items-baseline gap-x-7 gap-y-2 border-t border-[var(--shell-border)] pt-5 text-sm text-[var(--shell-muted)]">
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <dt className="tabular font-semibold text-[var(--shell-ink)]">{MAX_HELD_BOOKS}</dt>
              <dd>books max</dd>
            </div>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <dt className="tabular font-semibold text-[var(--shell-ink)]">
                {DEFAULT_BORROW_DAYS}
              </dt>
              <dd>day borrow</dd>
            </div>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <dt className="tabular font-semibold text-[var(--shell-ink)]">
                {PICKUP_WINDOW_DAYS}
              </dt>
              <dd>day pickup</dd>
            </div>
          </dl>
        </section>

        {/* Right Alabaster Sign-In Surface */}
        <section className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="surface-card mx-auto w-full max-w-[26rem] p-7 sm:p-9">
            <h2 className="font-serif text-[1.75rem] leading-tight font-semibold tracking-tight text-[var(--ink-primary)]">
              Sign in
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Use your <span className="font-mono text-[13px]">@dnsc.edu.ph</span> Google account.
            </p>

            {!configured ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg bg-[var(--status-borrowed-bg)] px-3.5 py-3 text-sm text-[var(--status-borrowed-ink)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Local setup incomplete</p>
                  <p className="mt-0.5 text-xs leading-relaxed">
                    Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to{" "}
                    <code className="font-mono">.env.local</code> and restart the dev server.
                  </p>
                </div>
              </div>
            ) : null}

            {authError ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg bg-[var(--status-danger-bg)] px-3.5 py-3 text-sm text-[var(--status-danger-ink)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{authError}</p>
              </div>
            ) : null}

            <div className="mt-6">
              <button
                type="button"
                disabled={googleBusy || demoBusy}
                onClick={handleGoogleSignIn}
                className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)] disabled:opacity-60"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white">
                  <GoogleMark />
                </span>
                {googleBusy ? "Redirecting to Google..." : "Continue with Google"}
              </button>
              <p className="mt-3 text-xs text-[var(--ink-muted)]">
                New students enter their Student ID once after signing in.
              </p>
            </div>

            {env.enableDemoLogin ? (
              <div className="mt-7 border-t border-[var(--seam-hairline)] pt-5">
                <p className="text-xs font-medium text-[var(--status-borrowed-ink)]">
                  Local demo sign-in (disabled in production)
                </p>
                <form
                  onSubmit={handleDemoSubmit}
                  aria-label="Development demo sign-in"
                  className="mt-3.5 space-y-3.5"
                >
                  <div>
                    <label
                      htmlFor="demo-email"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Email
                    </label>
                    <input
                      id="demo-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={demoEmail}
                      onChange={(e) => setDemoEmail(e.target.value)}
                      placeholder="demo.student@dnsc.edu.ph"
                      className="field-input mt-1"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="demo-password"
                        className="block text-sm font-medium text-[var(--ink-primary)]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        aria-pressed={showPassword}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    <input
                      id="demo-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={demoPassword}
                      onChange={(e) => setDemoPassword(e.target.value)}
                      className="field-input mt-1"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={demoBusy || googleBusy}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[var(--seam-strong)] bg-[var(--canvas-vellum)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)] disabled:opacity-50"
                  >
                    {demoBusy ? "Signing in..." : "Sign in with demo account"}
                  </button>
                </form>
              </div>
            ) : null}
          </div>

          <p className="mx-auto mt-6 max-w-[26rem] text-center text-xs text-[var(--ink-muted)]">
            Covers by{" "}
            <a
              href={OPEN_LIBRARY_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--seam-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
            >
              Open Library
            </a>
          </p>
        </section>
      </main>
    </div>
  );
}
