"use client";

import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { getSupabaseClient } from "@/lib/supabase";

/**
 * OAuth PKCE landing route. Exchanges authorization code (if present), scrubs URL
 * parameters via router.replace so auth codes never linger in history, then delegates
 * profile bootstrap and role routing to HomePage / AuthProvider.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function finishSignIn() {
      const params = new URLSearchParams(window.location.search);
      const oauthError = params.get("error_description") || params.get("error");
      if (oauthError) {
        if (!cancelled) {
          setErrorText(oauthError);
        }
        return;
      }

      const supabase = getSupabaseClient();
      const code = params.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // If Supabase SDK auto-exchanged the PKCE code on init, session will already exist.
          const { data: sessionData } = await supabase.auth.getSession();
          if (!sessionData.session) {
            if (!cancelled) {
              setErrorText(error.message);
            }
            return;
          }
        }
      }

      if (!cancelled) {
        router.replace("/");
      }
    }

    void finishSignIn();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)]">
      <ColdStartBanner />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 text-center">
        {errorText ? (
          <div className="surface-card p-7 text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-ink)]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-xl font-semibold text-[var(--ink-primary)]">
              Sign-in could not be completed
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">{errorText}</p>
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
            >
              Return to sign-in
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <BrandMark className="h-8 w-8 text-[var(--shell-forest)]" />
            <h1 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
              Signing you in...
            </h1>
          </div>
        )}
      </main>
    </div>
  );
}
