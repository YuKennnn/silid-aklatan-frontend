"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { homeRouteForProfile, useAuth } from "@/features/auth/AuthProvider";

/**
 * Guards all /admin/* routes strictly to admin accounts.
 * Mirrors backend require_admin; backend still enforces every request independently.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    if (profile && !isAdmin) {
      router.replace(homeRouteForProfile(profile));
    }
  }, [profile, isAdmin, router]);

  if (!profile || !isAdmin) {
    return null;
  }

  return <>{children}</>;
}
