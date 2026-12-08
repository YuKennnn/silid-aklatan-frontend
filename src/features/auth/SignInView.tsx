"use client";

import { AlertCircle, ChevronDown, Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { ALLOWED_EMAIL_DOMAIN, OPEN_LIBRARY_BASE_URL } from "@/lib/constants";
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
  const [demoOpen, setDemoOpen] = useState(false);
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
            hd: ALLOWED_EMAIL_DOMAIN,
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
    <div className="flex h-dvh flex-col overflow-y-auto bg-[var(--canvas-vellum)]">
      <ColdStartBanner />

      <main className="safe-top mx-auto flex w-full max-w-[27rem] flex-1 flex-col justify-center px-4 py-6 sm:px-6">
        <div className="my-auto w-full space-y-6">
          {/* Top Brand Title */}
          <header className="text-center">
            <div className="inline-flex items-center justify-center gap-2.5">
              <BrandMark className="h-7 w-7 shrink-0 text-[var(--shell-forest)]" />
              <h1 className="font-serif text-3xl leading-none font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[2.25rem]">
                Silid Aklatan
              </h1>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-secondary)] sm:text-sm">
              Davao del Norte State College Learning Resource Center
            </p>
          </header>

          {/* Centered Sign-In Container */}
          <section
            aria-labelledby="signin-heading"
            className="surface-card p-6 sm:p-8"
          >
            <div className="text-center">
              <h2
                id="signin-heading"
                className="font-serif text-xl leading-tight font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
              >
                Sign in to the library
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                Use your{" "}
                <span className="font-mono text-[12px] text-[var(--ink-primary)] sm:text-[13px]">
                  @{ALLOWED_EMAIL_DOMAIN}
                </span>{" "}
                Google account.
              </p>
            </div>

            {!configured ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg bg-[var(--status-borrowed-bg)] px-3.5 py-2.5 text-xs text-[var(--status-borrowed-ink)] sm:text-sm"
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
                className="mt-4 flex items-start gap-2.5 rounded-lg bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--status-danger-ink)] sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{authError}</p>
              </div>
            ) : null}

            <div className="mt-5">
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
            </div>

            {env.enableDemoLogin ? (
              <div className="mt-4 border-t border-[var(--seam-hairline)] pt-3.5">
                <button
                  type="button"
                  aria-expanded={demoOpen}
                  aria-controls="local-demo-form"
                  onClick={() => setDemoOpen((prev) => !prev)}
                  className="flex min-h-9 w-full items-center justify-between rounded-lg px-2 text-xs font-medium text-[var(--status-borrowed-ink)] transition-colors hover:bg-[var(--canvas-vellum)]"
                >
                  <span>Local demo sign-in (dev only)</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${demoOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                {demoOpen ? (
                  <form
                    id="local-demo-form"
                    onSubmit={handleDemoSubmit}
                    aria-label="Development demo sign-in"
                    className="mt-3 space-y-3"
                  >
                    <div>
                      <label
                        htmlFor="demo-email"
                        className="block text-xs font-medium text-[var(--ink-primary)]"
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
                          className="block text-xs font-medium text-[var(--ink-primary)]"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          aria-pressed={showPassword}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
                ) : null}
              </div>
            ) : null}

          </section>
        </div>
      </main>

      <footer className="safe-bottom shrink-0 px-4 pt-1 text-center text-xs text-[var(--ink-muted)]">
        <span>Philippine Time (UTC+8)</span>
        {" · "}
        <span>
          Covers by{" "}
          <a
            href={OPEN_LIBRARY_BASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--seam-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
          >
            Open Library
          </a>
        </span>
      </footer>
    </div>
  );
}
