"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { homeRouteForProfile, useAuth } from "@/features/auth/AuthProvider";
import { StudentIdForm } from "@/features/auth/StudentIdForm";

export default function StudentIdOnboardingPage() {
  const router = useRouter();
  const { status, profile } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated" || status === "forbidden" || status === "error") {
      router.replace("/");
      return;
    }
    if (status === "authenticated" && profile && !profile.needs_student_id) {
      router.replace(homeRouteForProfile(profile));
    }
  }, [status, profile, router]);

  if (status !== "authenticated" || !profile || !profile.needs_student_id) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--canvas-vellum)] px-4">
        <BrandMark className="h-8 w-8 text-[var(--shell-forest)]" />
        <p className="text-sm text-[var(--ink-secondary)]">Checking registration...</p>
      </main>
    );
  }

  return <StudentIdForm />;
}
