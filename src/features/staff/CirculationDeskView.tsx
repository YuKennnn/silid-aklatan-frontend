"use client";

import {
  AlertCircle,
  CheckCircle2,
  HandHelping,
  RefreshCw,
  RotateCcw,
  UserSearch,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { OverdueBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { useAuth } from "@/features/auth/AuthProvider";
import { isApiError } from "@/lib/api/errors";
import {
  listStaffBorrowRequests,
  markBorrowReady,
  returnBorrowRecord,
} from "@/lib/api/staff";
import {
  DEFAULT_PAGE_SIZE,
  STAFF_QUEUE_STATUSES,
  type StaffQueueStatus,
} from "@/lib/constants";
import { formatManilaDateTime } from "@/lib/date";
import type { StaffBorrowPage, StaffBorrowRecord } from "@/lib/types";
import { HandoverDialog } from "./HandoverDialog";
import { RejectDialog } from "./RejectDialog";

type QueueCounts = Partial<Record<StaffQueueStatus, number>>;

export function CirculationDeskView() {
  const { profile } = useAuth();
  const { notifySuccess, notifyError } = useToast();
  const isLibrarian = profile?.role === "librarian";

  const [activeStatus, setActiveStatus] = useState<StaffQueueStatus>("Requested");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [pageData, setPageData] = useState<StaffBorrowPage | null>(null);
  const [counts, setCounts] = useState<QueueCounts>({});
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [readyTarget, setReadyTarget] = useState<StaffBorrowRecord | null>(null);
  const [markingReady, setMarkingReady] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<StaffBorrowRecord | null>(null);
  const [handoverTarget, setHandoverTarget] = useState<StaffBorrowRecord | null>(null);
  const [returnTarget, setReturnTarget] = useState<StaffBorrowRecord | null>(null);
  const [returning, setReturning] = useState(false);

  const activeStatusRef = useRef<StaffQueueStatus>(activeStatus);
  useEffect(() => {
    activeStatusRef.current = activeStatus;
  }, [activeStatus]);

  const requestKey = `${activeStatus}|${page}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  const triggerRefresh = useCallback(async () => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    listStaffBorrowRequests({
      status: activeStatus,
      page,
      page_size: DEFAULT_PAGE_SIZE,
    })
      .then((res) => {
        if (cancelled) return;
        setPageData(res);
        setCounts((prev) => ({ ...prev, [activeStatus]: res.total }));
        setErrorText(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (cancelled) return;
        setErrorText(isApiError(error) ? error.detail : "Could not load circulation records.");
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [activeStatus, page, requestKey]);

  useEffect(() => {
    let cancelled = false;
    const otherStatuses = STAFF_QUEUE_STATUSES.filter((s) => s !== activeStatusRef.current);

    Promise.all(
      otherStatuses.map(async (queueStatus) => {
        try {
          const res = await listStaffBorrowRequests({
            status: queueStatus,
            page: 1,
            page_size: 1,
          });
          return [queueStatus, res.total] as const;
        } catch {
          return [queueStatus, undefined] as const;
        }
      }),
    ).then((entries) => {
      if (cancelled) return;
      setCounts((prev) => {
        const next: QueueCounts = { ...prev };
        for (const [key, value] of entries) {
          if (value !== undefined) next[key] = value;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  async function handleConfirmMarkReady() {
    if (!readyTarget) return;
    setMarkingReady(true);
    try {
      await markBorrowReady(readyTarget.id);
      notifySuccess(`Marked "${readyTarget.book.title}" ready for pickup.`);
      setReadyTarget(null);
      setReloadTick((n) => n + 1);
    } catch (error) {
      notifyError(error);
      if (isApiError(error) && error.status === 409) {
        setReadyTarget(null);
        setReloadTick((n) => n + 1);
      }
    } finally {
      setMarkingReady(false);
    }
  }

  async function handleConfirmReturn() {
    if (!returnTarget) return;
    setReturning(true);
    try {
      await returnBorrowRecord(returnTarget.id);
      notifySuccess(`Recorded return for "${returnTarget.book.title}" (#${returnTarget.id}).`);
      setReturnTarget(null);
      setReloadTick((n) => n + 1);
    } catch (error) {
      notifyError(error);
      if (isApiError(error) && error.status === 409) {
        setReturnTarget(null);
        setReloadTick((n) => n + 1);
      }
    } finally {
      setReturning(false);
    }
  }

  const hasActions =
    isLibrarian &&
    (activeStatus === "Requested" ||
      activeStatus === "Ready for pickup" ||
      activeStatus === "Borrowed");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
            {isLibrarian ? "Circulation Desk" : "Borrow Requests"}
          </h1>
          {!isLibrarian ? (
            <span className="inline-flex items-center rounded-full bg-[var(--panel-stone)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
              Read-only
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void triggerRefresh()}
            aria-label="Refresh queues"
            title="Refresh"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--panel-stone)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)] disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
          {isLibrarian ? (
            <Link
              href="/staff/walk-in"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)]"
            >
              <UserSearch className="h-4 w-4" aria-hidden="true" />
              Find student / Walk-in
            </Link>
          ) : null}
        </div>
      </div>

      {/* Live Queue Tabs */}
      <div
        role="tablist"
        aria-label="Borrow record queues"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
      >
        {STAFF_QUEUE_STATUSES.map((queueStatus) => {
          const isActive = activeStatus === queueStatus;
          const total = counts[queueStatus];
          return (
            <button
              key={queueStatus}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveStatus(queueStatus);
                setPage(1);
              }}
              className={`flex flex-col items-start rounded-xl px-4 py-3 text-left transition-all ${
                isActive
                  ? "bg-[var(--shell-forest)] text-[var(--shell-ink)] shadow-sm"
                  : "surface-card text-[var(--ink-primary)] hover:bg-[var(--panel-stone)]"
              }`}
            >
              <span
                className={`text-xs font-medium ${
                  isActive ? "text-[var(--shell-muted)]" : "text-[var(--ink-muted)]"
                }`}
              >
                {queueStatus}
              </span>
              <span className="tabular mt-1 font-serif text-2xl leading-none font-semibold">
                {total === undefined ? "—" : total}
              </span>
            </button>
          );
        })}
      </div>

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
            onClick={() => void triggerRefresh()}
            className="font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !pageData ? (
        <div className="skeleton h-64 w-full rounded-xl" aria-busy="true" />
      ) : pageData && pageData.items.length === 0 ? (
        <EmptyState
          title={`No ${activeStatus.toLowerCase()} records`}
          description={
            activeStatus === "Requested"
              ? "Waiting student requests appear here oldest first."
              : `No borrow records are currently in "${activeStatus}".`
          }
        />
      ) : pageData ? (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="desk-queue-caption"
            className="ledger-table-region"
          >
            <table className="ledger-table">
              <caption id="desk-queue-caption" className="visually-hidden">
                {activeStatus} borrow records (
                {activeStatus === "Returned" ? "newest return first" : "oldest first"})
              </caption>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Book</th>
                  <th scope="col">Student</th>
                  <th scope="col">Dates (PH)</th>
                  <th scope="col">Status</th>
                  {hasActions ? <th scope="col">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {pageData.items.map((record) => (
                    <tr key={record.id}>
                      <th
                        scope="row"
                        className="tabular font-mono text-xs font-medium text-[var(--ink-muted)]"
                      >
                        #{record.id}
                      </th>
                      <td className="min-w-[14rem]">
                        <p className="font-serif text-base leading-snug font-semibold text-[var(--ink-primary)]">
                          {record.book.title}
                        </p>
                        <p className="text-xs text-[var(--ink-secondary)]">{record.book.author}</p>
                      </td>
                      <td className="min-w-[10rem]">
                        <p className="text-sm font-medium text-[var(--ink-primary)] capitalize">
                          {record.student.name || "Unnamed student"}
                        </p>
                        <p className="tabular font-mono text-xs text-[var(--ink-muted)]">
                          {record.student.student_id || "No ID"}
                        </p>
                      </td>
                      <td className="min-w-[12rem] space-y-0.5 text-xs text-[var(--ink-secondary)]">
                        {record.requested_at ? (
                          <p className="tabular">
                            Requested {formatManilaDateTime(record.requested_at)}
                          </p>
                        ) : null}
                        {record.pickup_until ? (
                          <p className="tabular font-medium text-[var(--status-available-ink)]">
                            Pick up by {formatManilaDateTime(record.pickup_until)}
                          </p>
                        ) : null}
                        {record.borrowed_at ? (
                          <p className="tabular">
                            Borrowed {formatManilaDateTime(record.borrowed_at)}
                          </p>
                        ) : null}
                        {record.due_at ? (
                          <p
                            className="tabular font-semibold"
                            style={{
                              color: record.is_overdue
                                ? "var(--status-danger-ink)"
                                : "var(--ink-primary)",
                            }}
                          >
                            Due {formatManilaDateTime(record.due_at)}
                          </p>
                        ) : null}
                        {record.returned_at ? (
                          <p className="tabular">
                            Returned {formatManilaDateTime(record.returned_at)}
                          </p>
                        ) : null}
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={record.status} />
                          {record.is_overdue ? <OverdueBadge /> : null}
                        </div>
                      </td>
                      {hasActions ? (
                        <td className="whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {activeStatus === "Requested" ? (
                              <button
                                type="button"
                                onClick={() => setReadyTarget(record)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--status-available-bg)] px-2.5 text-xs font-semibold text-[var(--status-available-ink)] transition-opacity hover:opacity-85"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Mark Ready
                              </button>
                            ) : null}

                            {activeStatus === "Requested" || activeStatus === "Ready for pickup" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setHandoverTarget(record)}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--shell-forest)] px-2.5 text-xs font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
                                >
                                  <HandHelping className="h-3.5 w-3.5" aria-hidden="true" />
                                  Hand Over
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectTarget(record)}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--status-danger-bg)] px-2.5 text-xs font-semibold text-[var(--status-danger-ink)] transition-opacity hover:opacity-85"
                                >
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  Reject
                                </button>
                              </>
                            ) : null}

                            {activeStatus === "Borrowed" ? (
                              <button
                                type="button"
                                onClick={() => setReturnTarget(record)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                Record Return
                              </button>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pageData.page}
            pageSize={pageData.page_size}
            total={pageData.total}
            disabled={loading}
            onPageChange={setPage}
          />
        </>
      ) : null}

      {isLibrarian ? (
        <>
          <RejectDialog
            record={rejectTarget}
            onClose={() => setRejectTarget(null)}
            onSuccess={triggerRefresh}
          />

          <HandoverDialog
            record={handoverTarget}
            onClose={() => setHandoverTarget(null)}
            onSuccess={triggerRefresh}
          />

          <ConfirmDialog
            open={readyTarget !== null}
            title="Mark ready for pickup?"
            description="Starts the 2-day pickup window for this student."
            confirmLabel="Mark ready"
            loadingLabel="Updating..."
            cancelLabel="Cancel"
            variant="primary"
            isLoading={markingReady}
            details={
              readyTarget ? (
                <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
                  <p className="font-serif font-semibold text-[var(--ink-primary)]">
                    {readyTarget.book.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    <span className="tabular font-mono">#{readyTarget.id}</span> ·{" "}
                    <span className="capitalize">{readyTarget.student.name || "Unnamed"}</span>
                    {readyTarget.student.student_id ? (
                      <span className="tabular font-mono"> ({readyTarget.student.student_id})</span>
                    ) : null}
                  </p>
                </div>
              ) : null
            }
            onConfirm={() => void handleConfirmMarkReady()}
            onClose={() => setReadyTarget(null)}
          />

          <ConfirmDialog
            open={returnTarget !== null}
            title="Confirm book return?"
            description="This frees the copy immediately and cannot be undone."
            confirmLabel="Confirm Return"
            loadingLabel="Recording..."
            cancelLabel="Cancel"
            variant="danger"
            isLoading={returning}
            details={
              returnTarget ? (
                <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
                  <p className="font-serif font-semibold text-[var(--ink-primary)]">
                    {returnTarget.book.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    <span className="tabular font-mono">#{returnTarget.id}</span> ·{" "}
                    <span className="capitalize">{returnTarget.student.name || "Unnamed"}</span>
                    {returnTarget.student.student_id ? (
                      <span className="tabular font-mono"> ({returnTarget.student.student_id})</span>
                    ) : null}
                  </p>
                </div>
              ) : null
            }
            onConfirm={() => void handleConfirmReturn()}
            onClose={() => setReturnTarget(null)}
          />
        </>
      ) : null}
    </div>
  );
}
