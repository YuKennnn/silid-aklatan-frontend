"use client";

import { AlertCircle, IdCard, Library, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { searchBooks } from "@/lib/api/books";
import { isApiError } from "@/lib/api/errors";
import {
  DEFAULT_PAGE_SIZE,
  MAX_TEXT_LENGTH,
  SUBJECTS,
  type Subject,
} from "@/lib/constants";
import type { BookPage } from "@/lib/types";
import { isValidSubject } from "@/lib/validation";
import { BookCard } from "./BookCard";

interface FilterBarProps {
  initialQ: string;
  initialSubject: Subject | "";
  initialAvailableOnly: boolean;
  hasFilters: boolean;
  loading: boolean;
  onApply: (next: { q: string; subject: Subject | ""; available_only: boolean }) => void;
  onReset: () => void;
}

function CatalogFilterForm({
  initialQ,
  initialSubject,
  initialAvailableOnly,
  hasFilters,
  loading,
  onApply,
  onReset,
}: FilterBarProps) {
  const [queryInput, setQueryInput] = useState(initialQ);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply({
      q: queryInput,
      subject: initialSubject,
      available_only: initialAvailableOnly,
    });
  }

  return (
    <search>
      <form
        onSubmit={handleSubmit}
        aria-label="Filter library catalog"
        className="surface-card flex flex-col gap-2 p-2 md:flex-row md:items-center md:gap-1.5"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="catalog-search-q" className="visually-hidden">
            Search title or author phrase
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            id="catalog-search-q"
            name="q"
            type="search"
            maxLength={MAX_TEXT_LENGTH}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search title or author..."
            className="min-h-10 w-full rounded-lg bg-transparent py-2 pr-3 pl-9 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] md:text-sm"
          />
        </div>

        <span
          aria-hidden="true"
          className="hidden h-6 w-px shrink-0 bg-[var(--seam-hairline)] md:block"
        />

        <div className="md:w-52 md:shrink-0">
          <label htmlFor="catalog-subject" className="visually-hidden">
            Subject
          </label>
          <select
            id="catalog-subject"
            name="subject"
            value={initialSubject}
            onChange={(e) =>
              onApply({
                q: queryInput,
                subject: e.target.value as Subject | "",
                available_only: initialAvailableOnly,
              })
            }
            className="field-select-inline text-base md:text-sm"
          >
            <option value="">All subjects</option>
            {SUBJECTS.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 md:shrink-0">
          <label
            htmlFor="catalog-available-only"
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors select-none ${
              initialAvailableOnly
                ? "bg-[var(--status-available-bg)] text-[var(--status-available-ink)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--canvas-vellum)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <input
              id="catalog-available-only"
              name="available_only"
              type="checkbox"
              checked={initialAvailableOnly}
              onChange={(e) =>
                onApply({
                  q: queryInput,
                  subject: initialSubject,
                  available_only: e.target.checked,
                })
              }
              className="h-3.5 w-3.5 accent-[var(--status-available-ink)]"
            />
            Available
          </label>

          <div className="flex items-center gap-1.5">
            {hasFilters ? (
              <button
                type="button"
                onClick={onReset}
                aria-label="Clear filters"
                title="Clear filters"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--panel-stone)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)] disabled:opacity-60"
            >
              Search
            </button>
          </div>
        </div>
      </form>
    </search>
  );
}

export function CatalogBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();

  const urlQ = searchParams.get("q") || "";
  const rawSubject = searchParams.get("subject") || "";
  const urlSubject: Subject | "" = isValidSubject(rawSubject) ? rawSubject : "";
  const urlAvailableOnly = searchParams.get("available_only") === "true";
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const urlPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const [result, setResult] = useState<BookPage | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const requestKey = `${urlQ}|${urlSubject}|${urlAvailableOnly}|${urlPage}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    searchBooks(
      {
        q: urlQ,
        subject: urlSubject,
        available_only: urlAvailableOnly,
        page: urlPage,
        page_size: DEFAULT_PAGE_SIZE,
      },
      { signal: controller.signal },
    )
      .then((pageData) => {
        if (cancelled) return;
        setResult(pageData);
        setErrorText(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setErrorText(
          isApiError(error) ? error.detail : "Unable to load the book catalog right now.",
        );
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [urlQ, urlSubject, urlAvailableOnly, urlPage, requestKey]);

  function pushFilters(next: {
    q: string;
    subject: Subject | "";
    available_only: boolean;
    page: number;
  }) {
    const params = new URLSearchParams();
    const trimmedQ = next.q.trim();
    if (trimmedQ) params.set("q", trimmedQ);
    if (next.subject) params.set("subject", next.subject);
    if (next.available_only) params.set("available_only", "true");
    if (next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    router.push(qs ? `/catalog?${qs}` : "/catalog");
  }

  const hasFilters = Boolean(urlQ || urlSubject || urlAvailableOnly);
  const isStaff = profile?.role === "librarian" || profile?.role === "admin";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
            Catalog
          </h1>
          {result ? (
            <p className="tabular text-sm text-[var(--ink-muted)]" role="status">
              {result.total} {result.total === 1 ? "title" : "titles"}
              {loading ? " · updating..." : ""}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile?.role === "student" && profile.needs_student_id ? (
            <Link
              href="/onboarding/student-id"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--status-borrowed-bg)] px-3.5 text-xs font-semibold text-[var(--status-borrowed-ink)] transition-opacity hover:opacity-85"
            >
              <IdCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Add Student ID to borrow
            </Link>
          ) : null}

          {isStaff ? (
            <Link
              href="/staff/catalog"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--shell-forest)] px-3.5 text-xs font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
            >
              <Library className="h-3.5 w-3.5" aria-hidden="true" />
              Manage catalog
            </Link>
          ) : null}
        </div>
      </div>

      <CatalogFilterForm
        key={`${urlQ}|${urlSubject}|${urlAvailableOnly}`}
        initialQ={urlQ}
        initialSubject={urlSubject}
        initialAvailableOnly={urlAvailableOnly}
        hasFilters={hasFilters}
        loading={loading}
        onApply={(next) => pushFilters({ ...next, page: 1 })}
        onReset={() => router.push("/catalog")}
      />

      {errorText ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger-ink)]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorText}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !result ? (
        <div
          className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
          aria-busy="true"
          aria-label="Loading books"
        >
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index}>
              <div className="skeleton aspect-[2/3] w-full rounded-[6px]" />
              <div className="skeleton mt-3 h-4 w-4/5" />
              <div className="skeleton mt-1.5 h-3 w-3/5" />
            </div>
          ))}
        </div>
      ) : result && result.items.length === 0 ? (
        <EmptyState
          title="No matching books"
          description={
            hasFilters
              ? "Try a shorter phrase from the title or author, or switch to all subjects."
              : "No books are in the catalog yet."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => router.push("/catalog")}
                className="inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : result ? (
        <>
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 pt-1 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {result.items.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>

          <Pagination
            page={result.page}
            pageSize={result.page_size}
            total={result.total}
            disabled={loading}
            onPageChange={(nextPage) =>
              pushFilters({
                q: urlQ,
                subject: urlSubject,
                available_only: urlAvailableOnly,
                page: nextPage,
              })
            }
          />
        </>
      ) : null}
    </div>
  );
}
