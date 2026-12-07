"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/features/auth/AuthProvider";

/**
 * Guards all /staff/* routes to librarian and admin accounts only.
 * Mirrors backend require_staff; backend still enforces every request independently.
 */
export default function StaffLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { profile } = useAuth();
  const isStaff = profile?.role === "librarian" || profile?.role === "admin";

  useEffect(() => {
    if (profile && !isStaff) {
      router.replace("/catalog");
    }
  }, [profile, isStaff, router]);

  if (!profile || !isStaff) {
    return null;
  }

  return <>{children}</>;
}
