"use client";

import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { getSupabaseClient } from "@/lib/supabase";

/**
 * OAuth PKCE landing route. Exchanges authorization code (if present), scrubs URL
 * parameters immediately so auth codes never linger in history, then delegates
 * profile bootstrap and role routing to HomePage / AuthProvider.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorText, setErrorText] = useState<string | null>(null);
  const startedRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    async function finishSignIn() {
      const params = new URLSearchParams(window.location.search);
      const oauthError = params.get("error_description") || params.get("error");
      const code = params.get("code");

      // Scrub OAuth parameters from the URL bar and history immediately after reading.
      if (window.location.search || window.location.hash) {
        window.history.replaceState({}, "", "/auth/callback");
      }

      if (oauthError) {
        if (mountedRef.current) {
          setErrorText(oauthError);
        }
        return;
      }

      try {
        const supabase = getSupabaseClient();
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            const { data: sessionData } = await supabase.auth.getSession();
            if (!sessionData.session) {
              if (mountedRef.current) {
                setErrorText(error.message);
              }
              return;
            }
          }
        }

        if (mountedRef.current) {
          router.replace("/");
        }
      } catch {
        if (mountedRef.current) {
          setErrorText("Unable to complete sign-in. Please try again.");
        }
      }
    }

    if (!startedRef.current) {
      startedRef.current = true;
      void finishSignIn();
    }

    return () => {
      mountedRef.current = false;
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
