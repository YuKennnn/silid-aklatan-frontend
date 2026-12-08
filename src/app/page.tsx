"use client";

import { AlertCircle, LogOut, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { homeRouteForProfile, useAuth } from "@/features/auth/AuthProvider";
import { SignInView } from "@/features/auth/SignInView";

export default function HomePage() {
  const router = useRouter();
  const { status, profile, errorMessage, refreshProfile, signOut } = useAuth();

  useEffect(() => {
    if (status === "authenticated" && profile) {
      router.replace(homeRouteForProfile(profile));
    }
  }, [status, profile, router]);

  if (status === "unauthenticated") {
    return <SignInView notice={errorMessage} />;
  }

  if (status === "forbidden" || status === "error") {
    const isForbidden = status === "forbidden";
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)]">
        <ColdStartBanner />
        <header className="forest-canvas safe-top border-b border-[var(--shell-border)] px-4 pb-3 text-[var(--shell-ink)] sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-6xl items-center gap-2.5">
            <BrandMark className="h-6 w-6 shrink-0 text-[var(--shell-ink)]" />
            <span className="font-serif text-lg leading-none font-semibold tracking-tight text-[var(--shell-ink)]">
              Silid Aklatan
            </span>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="surface-card p-6 sm:p-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-ink)]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              {isForbidden ? "Account cannot access Silid Aklatan" : "Could not load your profile"}
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              {errorMessage ||
                "Sign out and try again with an active @dnsc.edu.ph Google account."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!isForbidden ? (
                <button
                  type="button"
                  onClick={() => void refreshProfile()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Try again
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)]">
      <ColdStartBanner />
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
        <BrandMark className="h-8 w-8 text-[var(--shell-forest)]" />
        <h1 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
          Opening Silid Aklatan...
        </h1>
      </main>
    </div>
  );
}
