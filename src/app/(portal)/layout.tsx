"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { useAuth } from "@/features/auth/AuthProvider";

/**
 * Shared portal layout for all signed-in pages (/catalog, /borrowings, /assistant, /staff/*).
 * Enforces an active session + GET /me profile before rendering children.
 */
export default function PortalLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, profile, signOut } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated" || status === "forbidden" || status === "error") {
      router.replace("/");
    }
  }, [status, router]);

  if (status !== "authenticated" || !profile) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)]">
        <ColdStartBanner />
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
          <BrandMark className="h-8 w-8 text-[var(--shell-forest)]" />
          <p className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
            Loading library...
          </p>
        </main>
      </div>
    );
  }

  return (
    <AppShell profile={profile} onSignOut={signOut}>
      {children}
    </AppShell>
  );
}
