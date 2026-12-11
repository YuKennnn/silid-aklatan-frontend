"use client";

import {
  AlertCircle,
  ArrowLeft,
  BookMarked,
  ExternalLink,
  IdCard,
  Library,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookCover } from "@/components/ui/BookCover";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AvailabilityBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { useAuth } from "@/features/auth/AuthProvider";
import { getBook } from "@/lib/api/books";
import { getMyBorrowings, requestBook } from "@/lib/api/borrowing";
import { isApiError } from "@/lib/api/errors";
import {
  DEFAULT_BORROW_DAYS,
  MAX_HELD_BOOKS,
  OPEN_LIBRARY_BASE_URL,
  PICKUP_WINDOW_DAYS,
} from "@/lib/constants";
import type { Book, BorrowRecord } from "@/lib/types";

interface BookDetailViewProps {
  bookId: number;
}

export function BookDetailView({ bookId }: BookDetailViewProps) {
  const { profile } = useAuth();
  const { notifySuccess, notifyError } = useToast();

  const [book, setBook] = useState<Book | null>(null);
  const [activeBorrowings, setActiveBorrowings] = useState<BorrowRecord[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const isStudent = profile?.role === "student";
  const isLibrarian = profile?.role === "librarian";
  const requestKey = `${bookId}|${isStudent}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getBook(bookId),
      isStudent ? getMyBorrowings({ active: true, page_size: 20 }) : Promise.resolve(null),
    ])
      .then(([bookData, borrowPage]) => {
        if (cancelled) return;
        setBook(bookData);
        if (borrowPage) {
          setActiveBorrowings(borrowPage.items);
        }
        setErrorText(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (cancelled) return;
        setErrorText(isApiError(error) ? error.detail : "Could not load this book.");
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [bookId, isStudent, requestKey]);

  const existingRecord = activeBorrowings.find((record) => record.book.id === bookId) ?? null;
  const hasOverdue = activeBorrowings.some((record) => record.is_overdue);
  const atLimit = activeBorrowings.length >= MAX_HELD_BOOKS;

  async function handleConfirmRequest() {
    if (!book) return;
    setRequesting(true);
    try {
      await requestBook(book.id);
      setConfirmOpen(false);
      notifySuccess(`Borrow request submitted for "${book.title}".`);
      setReloadTick((n) => n + 1);
    } catch (error) {
      setConfirmOpen(false);
      notifyError(error);
      setReloadTick((n) => n + 1);
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link
          href="/catalog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to catalog
        </Link>
      </div>

      {loading && !book ? (
        <div className="surface-card grid gap-8 p-7 md:grid-cols-[14rem_minmax(0,1fr)]" aria-busy="true">
          <div className="skeleton aspect-[2/3] w-full rounded-[8px]" />
          <div className="space-y-4">
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-9 w-4/5" />
            <div className="skeleton h-5 w-1/2" />
            <div className="skeleton mt-6 h-12 w-48" />
          </div>
        </div>
      ) : errorText && !book ? (
        <div role="alert" className="surface-card p-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-ink)]">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-serif text-xl font-semibold text-[var(--ink-primary)]">
            Book unavailable
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{errorText}</p>
          <Link
            href="/catalog"
            className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
          >
            Return to catalog
          </Link>
        </div>
      ) : book ? (
        <div className="surface-card p-6 sm:p-9">
          <div className="grid gap-8 md:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-10">
            <div className="mx-auto w-44 md:mx-0 md:w-full">
              <BookCover
                bookId={book.id}
                title={book.title}
                author={book.author}
                coverId={book.cover_id}
                subject={book.subject}
                size="lg"
                className="shadow-[var(--shadow-book)]"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--ink-muted)]">
                <span>{book.subject}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular font-mono">#{book.id}</span>
              </div>

              <h1 className="mt-2 font-serif text-3xl leading-[1.15] font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[2.1rem]">
                {book.title}
              </h1>
              <p className="mt-2 text-base text-[var(--ink-secondary)]">{book.author}</p>

              <div className="mt-4">
                <AvailabilityBadge
                  available={book.copies_available}
                  total={book.copies_total}
                  isRetired={book.is_retired}
                />
              </div>

              <dl className="mt-6 flex flex-wrap gap-x-7 gap-y-2 border-y border-[var(--seam-hairline)] py-3.5 text-sm">
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Copies</dt>
                  <dd className="tabular mt-0.5 font-mono font-semibold text-[var(--ink-primary)]">
                    {book.copies_available}/{book.copies_total}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Borrow period</dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {DEFAULT_BORROW_DAYS} days
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Pickup window</dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {PICKUP_WINDOW_DAYS} days after ready
                  </dd>
                </div>
              </dl>

              <div className="mt-6 space-y-4">
                {isStudent ? (
                  profile.needs_student_id ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--status-borrowed-bg)] px-4 py-3.5">
                      <p className="text-sm font-medium text-[var(--status-borrowed-ink)]">
                        Save your Student ID once before requesting books.
                      </p>
                      <Link
                        href="/onboarding/student-id"
                        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        <IdCard className="h-4 w-4" aria-hidden="true" />
                        Add Student ID
                      </Link>
                    </div>
                  ) : existingRecord ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--status-available-bg)] px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <StatusBadge status={existingRecord.status} />
                        <span className="text-sm font-medium text-[var(--status-available-ink)]">
                          Active on your account
                        </span>
                      </div>
                      <Link
                        href="/borrowings"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--plate-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)]"
                      >
                        <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                        My Borrowings
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {hasOverdue ? (
                        <div
                          role="alert"
                          className="rounded-xl bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger-ink)]"
                        >
                          Return your overdue book at the desk before requesting another title.
                        </div>
                      ) : atLimit ? (
                        <div className="rounded-xl bg-[var(--status-borrowed-bg)] px-4 py-3 text-sm text-[var(--status-borrowed-ink)]">
                          You hold {activeBorrowings.length} of {MAX_HELD_BOOKS} allowed books.
                          Return or cancel one first.
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          disabled={requesting || book.copies_available === 0}
                          onClick={() => setConfirmOpen(true)}
                          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <BookMarked className="h-4 w-4" aria-hidden="true" />
                          {book.copies_available === 0
                            ? "No copies available"
                            : "Request to Borrow"}
                        </button>
                        <span className="tabular font-mono text-xs text-[var(--ink-muted)]">
                          {activeBorrowings.length}/{MAX_HELD_BOOKS} held
                        </span>
                      </div>
                    </div>
                  )
                ) : isLibrarian ? (
                  <Link
                    href={`/staff/catalog?q=${encodeURIComponent(book.title)}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
                  >
                    <Library className="h-4 w-4" aria-hidden="true" />
                    Manage in catalog
                  </Link>
                ) : null}

                {book.ol_work_key ? (
                  <p className="pt-1 text-xs text-[var(--ink-muted)]">
                    <a
                      href={`${OPEN_LIBRARY_BASE_URL}${book.ol_work_key}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline decoration-[var(--seam-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
                    >
                      Open Library record
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen && book !== null}
        title="Request to borrow this book?"
        description={`Uses 1 of your ${MAX_HELD_BOOKS} active borrow slots. Standard period is ${DEFAULT_BORROW_DAYS} days with a ${PICKUP_WINDOW_DAYS}-day pickup window once ready.`}
        confirmLabel="Confirm request"
        loadingLabel="Requesting..."
        cancelLabel="Cancel"
        variant="primary"
        isLoading={requesting}
        details={
          book ? (
            <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
              <p className="font-serif font-semibold text-[var(--ink-primary)]">{book.title}</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{book.author}</p>
            </div>
          ) : null
        }
        onConfirm={() => void handleConfirmRequest()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
