"use client";

import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { AvailabilityBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { useAuth } from "@/features/auth/AuthProvider";
import { restoreBook, retireBook, searchBooks } from "@/lib/api/books";
import { isApiError } from "@/lib/api/errors";
import {
  DEFAULT_PAGE_SIZE,
  MAX_TEXT_LENGTH,
  SUBJECTS,
  type Subject,
} from "@/lib/constants";
import type { Book, BookPage } from "@/lib/types";
import { BookFormDialog } from "./BookFormDialog";

export function StaffCatalogView() {
  const { profile } = useAuth();
  const isLibrarian = profile?.role === "librarian";
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const { notifySuccess, notifyError } = useToast();

  const [queryInput, setQueryInput] = useState(initialQ);
  const [appliedQ, setAppliedQ] = useState(initialQ);
  const [subject, setSubject] = useState<Subject | "">("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [result, setResult] = useState<BookPage | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [retireTarget, setRetireTarget] = useState<Book | null>(null);
  const [retiring, setRetiring] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<Book | null>(null);
  const [restoring, setRestoring] = useState(false);

  const requestKey = `${appliedQ}|${subject}|${page}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  const triggerReload = useCallback(async () => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    searchBooks(
      {
        q: appliedQ,
        subject,
        available_only: false,
        page,
        page_size: DEFAULT_PAGE_SIZE,
      },
      { signal: controller.signal },
    )
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setErrorText(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setErrorText(isApiError(error) ? error.detail : "Could not load the catalog register.");
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [appliedQ, subject, page, requestKey]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedQ(queryInput.trim());
    setPage(1);
  }

  function handleReset() {
    setQueryInput("");
    setAppliedQ("");
    setSubject("");
    setPage(1);
  }

  async function handleConfirmRetire() {
    if (!retireTarget) return;
    setRetiring(true);
    try {
      await retireBook(retireTarget.id);
      notifySuccess(`Retired "${retireTarget.title}". Waiting requests were rejected.`);
      setRetireTarget(null);
      setReloadTick((n) => n + 1);
    } catch (error) {
      notifyError(error);
    } finally {
      setRetiring(false);
    }
  }

  async function handleConfirmRestore() {
    if (!restoreTarget) return;
    setRestoring(true);
    try {
      await restoreBook(restoreTarget.id);
      notifySuccess(`Restored "${restoreTarget.title}" to the active catalog.`);
      setRestoreTarget(null);
      setReloadTick((n) => n + 1);
    } catch (error) {
      notifyError(error);
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
            {isLibrarian ? "Manage Catalog" : "Catalog Inventory"}
          </h1>
          {!isLibrarian ? (
            <span className="inline-flex items-center rounded-full bg-[var(--panel-stone)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
              Read-only
            </span>
          ) : null}
          {result ? (
            <p className="tabular text-sm text-[var(--ink-muted)]" role="status">
              {result.total} {result.total === 1 ? "title" : "titles"}
            </p>
          ) : null}
        </div>

        {isLibrarian ? (
          <button
            type="button"
            onClick={() => {
              setEditingBook(null);
              setFormOpen(true);
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add book
          </button>
        ) : null}
      </div>

      <search>
        <form
          onSubmit={handleSearchSubmit}
          aria-label="Filter staff catalog"
          className="surface-card flex flex-col gap-2 p-2 md:flex-row md:items-center md:gap-1.5"
        >
          <div className="relative min-w-0 flex-1">
            <label htmlFor="staff-catalog-q" className="visually-hidden">
              Title or author
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              id="staff-catalog-q"
              type="search"
              maxLength={MAX_TEXT_LENGTH}
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search active and retired titles..."
              className="min-h-10 w-full rounded-lg bg-transparent py-2 pr-3 pl-9 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] md:text-sm"
            />
          </div>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px shrink-0 bg-[var(--seam-hairline)] md:block"
          />

          <div className="md:w-52 md:shrink-0">
            <label htmlFor="staff-catalog-subject" className="visually-hidden">
              Subject
            </label>
            <select
              id="staff-catalog-subject"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value as Subject | "");
                setPage(1);
              }}
              className="field-select-inline text-base md:text-sm"
            >
              <option value="">All subjects</option>
              {SUBJECTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-1.5 md:shrink-0">
            {appliedQ || subject ? (
              <button
                type="button"
                onClick={handleReset}
                aria-label="Clear catalog filters"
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
        </form>
      </search>

      {errorText ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger-ink)]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorText}</span>
          </div>
          <button
            type="button"
            onClick={() => void triggerReload()}
            className="font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !result ? (
        <div className="skeleton h-64 w-full rounded-xl" aria-busy="true" />
      ) : result && result.items.length === 0 ? (
        <EmptyState
          title="No books match this filter"
          description="Clear the search filter or add a new book to the catalog."
        />
      ) : result ? (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="staff-catalog-caption"
            className="ledger-table-region"
          >
            <table className="ledger-table">
              <caption id="staff-catalog-caption" className="visually-hidden">
                Staff catalog inventory including active and retired books
              </caption>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Title &amp; Author</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Availability</th>
                  {isLibrarian ? <th scope="col">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {result.items.map((book) => (
                    <tr key={book.id} className={book.is_retired ? "opacity-70" : undefined}>
                      <th
                        scope="row"
                        className="tabular font-mono text-xs font-medium text-[var(--ink-muted)]"
                      >
                        #{book.id}
                      </th>
                      <td className="min-w-[16rem]">
                        <p className="font-serif text-base leading-snug font-semibold text-[var(--ink-primary)]">
                          {book.title}
                        </p>
                        <p className="text-xs text-[var(--ink-secondary)]">{book.author}</p>
                      </td>
                      <td className="min-w-[11rem] text-xs text-[var(--ink-secondary)]">
                        {book.subject}
                      </td>
                      <td>
                        <AvailabilityBadge
                          available={book.copies_available}
                          total={book.copies_total}
                          isRetired={book.is_retired}
                        />
                      </td>
                      {isLibrarian ? (
                        <td className="whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBook(book);
                                setFormOpen(true);
                              }}
                              aria-label={`Edit ${book.title}`}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--panel-stone)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone-hover)]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            {book.is_retired ? (
                              <button
                                type="button"
                                onClick={() => setRestoreTarget(book)}
                                aria-label={`Restore ${book.title}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--status-available-bg)] px-2.5 text-xs font-semibold text-[var(--status-available-ink)] transition-opacity hover:opacity-85"
                              >
                                <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                                Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setRetireTarget(book)}
                                aria-label={`Retire ${book.title}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--status-danger-bg)] px-2.5 text-xs font-semibold text-[var(--status-danger-ink)] transition-opacity hover:opacity-85"
                              >
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                                Retire
                              </button>
                            )}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={result.page}
            pageSize={result.page_size}
            total={result.total}
            disabled={loading}
            onPageChange={setPage}
          />
        </>
      ) : null}

      {isLibrarian ? (
        <>
          <BookFormDialog
            open={formOpen}
            editingBook={editingBook}
            onClose={() => setFormOpen(false)}
            onSaved={triggerReload}
          />

          <ConfirmDialog
            open={retireTarget !== null}
            title="Retire this book?"
            description="Retiring hides this book from students and rejects waiting requests ('Requested' and 'Ready for pickup') with the reason 'Book retired'. Currently borrowed copies stay due until returned."
            confirmLabel="Retire book"
            loadingLabel="Retiring..."
            cancelLabel="Cancel"
            variant="danger"
            isLoading={retiring}
            details={
              retireTarget ? (
                <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
                  <p className="font-serif font-semibold text-[var(--ink-primary)]">
                    {retireTarget.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    {retireTarget.author} ·{" "}
                    <span className="tabular font-mono">#{retireTarget.id}</span>
                  </p>
                </div>
              ) : null
            }
            onConfirm={() => void handleConfirmRetire()}
            onClose={() => setRetireTarget(null)}
          />

          <ConfirmDialog
            open={restoreTarget !== null}
            title="Restore this book?"
            description="Restoring makes this title visible and borrowable to students again."
            confirmLabel="Restore book"
            loadingLabel="Restoring..."
            cancelLabel="Cancel"
            variant="primary"
            isLoading={restoring}
            details={
              restoreTarget ? (
                <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
                  <p className="font-serif font-semibold text-[var(--ink-primary)]">
                    {restoreTarget.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    {restoreTarget.author} ·{" "}
                    <span className="tabular font-mono">#{restoreTarget.id}</span>
                  </p>
                </div>
              ) : null
            }
            onConfirm={() => void handleConfirmRestore()}
            onClose={() => setRestoreTarget(null)}
          />
        </>
      ) : null}
    </div>
  );
}
