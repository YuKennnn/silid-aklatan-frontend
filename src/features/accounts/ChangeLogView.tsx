"use client";

import { AlertCircle, ArrowRight, RefreshCw, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { listAccountChanges } from "@/lib/api/accounts";
import { isApiError } from "@/lib/api/errors";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";
import { formatManilaDateTime } from "@/lib/date";
import type { ChangePage } from "@/lib/types";

export function ChangeLogView() {
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState<ChangePage | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const requestKey = `${page}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  const triggerReload = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    listAccountChanges({ page, page_size: DEFAULT_PAGE_SIZE }, { signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setErrorText(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setErrorText(isApiError(error) ? error.detail : "Could not load the change log right now.");
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [page, requestKey]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
            Change Log
          </h1>
          {data ? (
            <p className="tabular text-sm text-[var(--ink-muted)]" role="status">
              {data.total} {data.total === 1 ? "entry" : "entries"}
              {loading ? " · updating..." : ""}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={triggerReload}
            aria-label="Refresh change log"
            title="Refresh"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--panel-stone)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)] disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
          <Link
            href="/staff/accounts"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--panel-stone)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone-hover)]"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Manage Accounts
          </Link>
        </div>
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
            onClick={triggerReload}
            className="font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !data ? (
        <div className="skeleton h-64 w-full rounded-xl" aria-busy="true" />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          title="No account changes recorded yet"
          description="Every role update and Student ID correction made through Silid Aklatan appears here newest first."
          action={
            <Link
              href="/staff/accounts"
              className="inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
            >
              Open Manage Accounts
            </Link>
          }
        />
      ) : data ? (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="changelog-caption"
            className="ledger-table-region"
          >
            <table className="ledger-table">
              <caption id="changelog-caption" className="visually-hidden">
                Account role changes and Student ID fixes, newest first
              </caption>
              <thead>
                <tr>
                  <th scope="col">Date (PH)</th>
                  <th scope="col">Account</th>
                  <th scope="col">Change</th>
                  <th scope="col">Reason</th>
                  <th scope="col">Changed By</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((entry) => {
                  const isRole = entry.field === "role";
                  return (
                    <tr key={entry.id}>
                      <th
                        scope="row"
                        className="tabular font-mono text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)]"
                      >
                        {formatManilaDateTime(entry.changed_at)}
                      </th>
                      <td className="min-w-[12rem]">
                        <p className="text-sm font-semibold text-[var(--ink-primary)] capitalize">
                          {entry.account.name || "Unnamed account"}
                        </p>
                        <p className="font-mono text-xs text-[var(--ink-muted)]">
                          {entry.account.email}
                        </p>
                      </td>
                      <td className="min-w-[13rem]">
                        <span
                          className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: isRole
                              ? "var(--status-borrowed-bg)"
                              : "var(--status-requested-bg)",
                            color: isRole
                              ? "var(--status-borrowed-ink)"
                              : "var(--status-requested-ink)",
                          }}
                        >
                          {isRole ? "Role" : "Student ID"}
                        </span>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                          <span
                            className={`text-[var(--ink-secondary)] ${
                              isRole ? "capitalize" : "tabular font-mono"
                            }`}
                          >
                            {entry.old_value ?? "None"}
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                            aria-hidden="true"
                          />
                          <span
                            className={`font-semibold text-[var(--ink-primary)] ${
                              isRole ? "capitalize" : "tabular font-mono"
                            }`}
                          >
                            {entry.new_value}
                          </span>
                        </div>
                      </td>
                      <td className="min-w-[13rem] max-w-[20rem] text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {entry.reason}
                      </td>
                      <td className="min-w-[11rem]">
                        <p className="text-xs font-medium text-[var(--ink-primary)] capitalize">
                          {entry.changed_by.name || "Staff"}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {entry.changed_by.email}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            disabled={loading}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
