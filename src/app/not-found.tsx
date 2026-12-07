import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--canvas-vellum)] px-4 text-center">
      <BrandMark className="h-8 w-8 text-[var(--shell-forest)]" />
      <p className="tabular mt-4 font-mono text-sm text-[var(--ink-muted)]">404</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-[var(--ink-secondary)]">
        That page does not exist or is no longer available.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-[var(--shell-forest)] px-5 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
      >
        Back to Silid Aklatan
      </Link>
    </main>
  );
}
