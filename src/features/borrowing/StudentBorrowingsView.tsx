"use client";

import { AlertCircle, CalendarClock, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookCover } from "@/components/ui/BookCover";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { OverdueBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { homeRouteForProfile, useAuth } from "@/features/auth/AuthProvider";
import { cancelBorrowRequest, getMyBorrowings } from "@/lib/api/borrowing";
import { isApiError } from "@/lib/api/errors";
import { DEFAULT_PAGE_SIZE, MAX_HELD_BOOKS, WAITING_STATUSES } from "@/lib/constants";
import { formatManilaDateTime } from "@/lib/date";
import type { BorrowPage, BorrowRecord } from "@/lib/types";

type BorrowTab = "active" | "history";

export function StudentBorrowingsView() {
  const router = useRouter();
  const { profile } = useAuth();
  const { notifySuccess, notifyError } = useToast();

  const [tab, setTab] = useState<BorrowTab>("active");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState<BorrowPage | null>(null);
  const [activeTotal, setActiveTotal] = useState<number>(0);
  const [hasOverdue, setHasOverdue] = useState<boolean>(false);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BorrowRecord | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const isStudent = profile?.role === "student";
  const requestKey = `${tab}|${page}|${reloadTick}`;
  const loading = isStudent && loadedKey !== requestKey;

  useEffect(() => {
    if (profile && !isStudent) {
      router.replace(homeRouteForProfile(profile));
    }
  }, [profile, isStudent, router]);

  useEffect(() => {
    if (!isStudent) return;
    let cancelled = false;

    Promise.all([
      getMyBorrowings({
        active: tab === "active",
        page,
        page_size: DEFAULT_PAGE_SIZE,
      }),
      getMyBorrowings({ active: true, page: 1, page_size: 20 }),
    ])
      .then(([pageRes, activeSummary]) => {
        if (cancelled) return;
        setData(pageRes);
        setActiveTotal(activeSummary.total);
        setHasOverdue(activeSummary.items.some((item) => item.is_overdue));
        setErrorText(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (cancelled) return;
        setErrorText(isApiError(error) ? error.detail : "Could not load your borrow records.");
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [isStudent, tab, page, requestKey]);

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelBorrowRequest(cancelTarget.id);
      notifySuccess(`Cancelled request for "${cancelTarget.book.title}".`);
      setCancelTarget(null);
      setReloadTick((n) => n + 1);
    } catch (error) {
      notifyError(error);
      setCancelTarget(null);
      setReloadTick((n) => n + 1);
    } finally {
      setCancelling(false);
    }
  }

  if (!profile || !isStudent) {
    return null;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
          My Borrowings
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-2.5 rounded-full bg-[var(--panel-stone)] px-3.5 py-1.5 text-xs text-[var(--ink-secondary)]"
            aria-label={`${activeTotal} of ${MAX_HELD_BOOKS} active books held`}
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: MAX_HELD_BOOKS }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    idx < activeTotal
                      ? hasOverdue
                        ? "bg-[var(--status-danger-dot)]"
                        : "bg-[var(--shell-forest)]"
                      : "bg-[var(--seam-strong)]/60"
                  }`}
                />
              ))}
            </span>
            <span className="tabular font-mono font-semibold text-[var(--ink-primary)]">
              {activeTotal}/{MAX_HELD_BOOKS}
            </span>
            <span>held</span>
          </div>

          {profile.student_id ? (
            <span className="tabular rounded-full bg-[var(--panel-stone)] px-3 py-1.5 font-mono text-xs text-[var(--ink-secondary)]">
              {profile.student_id}
            </span>
          ) : (
            <Link
              href="/onboarding/student-id"
              className="rounded-full bg-[var(--status-borrowed-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--status-borrowed-ink)] transition-opacity hover:opacity-85"
            >
              Add Student ID
            </Link>
          )}
        </div>
      </div>

      {hasOverdue ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger-ink)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Overdue book:</strong> return it to the desk before requesting another title.
          </p>
        </div>
      ) : null}

      <div className="inline-flex rounded-xl bg-[var(--panel-stone)] p-1">
        <button
          type="button"
          aria-pressed={tab === "active"}
          onClick={() => {
            setTab("active");
            setPage(1);
          }}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition-all ${
            tab === "active"
              ? "bg-[var(--plate-elevated)] text-[var(--ink-primary)] shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          Active
          <span className="tabular font-mono text-xs text-[var(--ink-muted)]">{activeTotal}</span>
        </button>
        <button
          type="button"
          aria-pressed={tab === "history"}
          onClick={() => {
            setTab("history");
            setPage(1);
          }}
          className={`inline-flex min-h-9 items-center rounded-lg px-4 text-sm font-semibold transition-all ${
            tab === "history"
              ? "bg-[var(--plate-elevated)] text-[var(--ink-primary)] shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          History
        </button>
      </div>

      {errorText ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger-ink)]"
        >
          <span>{errorText}</span>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !data ? (
        <div className="surface-card divide-y divide-[var(--seam-hairline)]" aria-busy="true">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex gap-4 p-5">
              <div className="skeleton h-16 w-11 shrink-0 rounded-[4px]" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-24 rounded-full" />
                <div className="skeleton h-5 w-2/3" />
                <div className="skeleton h-3.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          title={tab === "active" ? "No active borrowings" : "No borrowing history"}
          description={
            tab === "active"
              ? "Requested and borrowed books appear here with pickup deadlines and due dates."
              : "Past borrow records will appear here."
          }
          action={
            <Link
              href="/catalog"
              className="inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
            >
              Browse catalog
            </Link>
          }
        />
      ) : data ? (
        <>
          <ul className="surface-card divide-y divide-[var(--seam-hairline)] overflow-hidden">
            {data.items.map((record) => {
              const canCancel = WAITING_STATUSES.has(record.status);

              return (
                <li key={record.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-4">
                      <BookCover
                        bookId={record.book.id}
                        title={record.book.title}
                        author={record.book.author}
                        coverId={record.book.cover_id}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={record.status} />
                          {record.is_overdue ? <OverdueBadge /> : null}
                          <span className="tabular font-mono text-xs text-[var(--ink-muted)]">
                            #{record.id}
                          </span>
                        </div>

                        <h2 className="mt-1.5 font-serif text-lg leading-snug font-semibold text-[var(--ink-primary)]">
                          <Link
                            href={`/catalog/${record.book.id}`}
                            className="transition-colors hover:text-[var(--accent-primary)]"
                          >
                            {record.book.title}
                          </Link>
                        </h2>
                        <p className="text-sm text-[var(--ink-secondary)]">{record.book.author}</p>

                        <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--ink-muted)]">
                          {record.requested_at ? (
                            <div>
                              <dt className="inline">Requested </dt>
                              <dd className="tabular inline text-[var(--ink-secondary)]">
                                {formatManilaDateTime(record.requested_at)}
                              </dd>
                            </div>
                          ) : null}
                          {record.borrowed_at ? (
                            <div>
                              <dt className="inline">Borrowed </dt>
                              <dd className="tabular inline text-[var(--ink-secondary)]">
                                {formatManilaDateTime(record.borrowed_at)}
                              </dd>
                            </div>
                          ) : null}
                          {record.due_at ? (
                            <div>
                              <dt className="inline">Due </dt>
                              <dd
                                className="tabular inline font-semibold"
                                style={{
                                  color: record.is_overdue
                                    ? "var(--status-danger-ink)"
                                    : "var(--ink-primary)",
                                }}
                              >
                                {formatManilaDateTime(record.due_at)}
                              </dd>
                            </div>
                          ) : null}
                          {record.returned_at ? (
                            <div>
                              <dt className="inline">Returned </dt>
                              <dd className="tabular inline text-[var(--ink-secondary)]">
                                {formatManilaDateTime(record.returned_at)}
                              </dd>
                            </div>
                          ) : null}
                        </dl>

                        {record.pickup_until ? (
                          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[var(--status-available-bg)] px-2.5 py-1 text-xs font-medium text-[var(--status-available-ink)]">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              Pick up by{" "}
                              <strong className="tabular">
                                {formatManilaDateTime(record.pickup_until)}
                              </strong>
                            </span>
                          </div>
                        ) : null}

                        {record.reason ? (
                          <p className="mt-2.5 rounded-lg bg-[var(--canvas-vellum)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                            <span className="font-semibold text-[var(--ink-primary)]">Reason: </span>
                            {record.reason}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {canCancel ? (
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => setCancelTarget(record)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--status-danger-bg)] px-3 text-xs font-semibold text-[var(--status-danger-ink)] transition-opacity hover:opacity-85"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel
                        </button>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            disabled={loading}
            onPageChange={setPage}
          />
        </>
      ) : null}

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel borrow request?"
        description="This releases your hold immediately. Copies are not guaranteed if you request again later."
        confirmLabel="Cancel request"
        loadingLabel="Cancelling..."
        cancelLabel="Keep request"
        variant="danger"
        isLoading={cancelling}
        details={
          cancelTarget ? (
            <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
              <p className="font-serif font-semibold text-[var(--ink-primary)]">
                {cancelTarget.book.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {cancelTarget.book.author} ·{" "}
                <span className="tabular font-mono">#{cancelTarget.id}</span>
              </p>
            </div>
          ) : null
        }
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
