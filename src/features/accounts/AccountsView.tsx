"use client";

import {
  AlertCircle,
  History,
  IdCard,
  RefreshCw,
  Search,
  UserCog,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { searchAccounts, searchAllAccounts } from "@/lib/api/accounts";
import { isApiError } from "@/lib/api/errors";
import { DEFAULT_PAGE_SIZE, MAX_TEXT_LENGTH } from "@/lib/constants";
import type { AccountOut, AccountPage, UserRole } from "@/lib/types";
import { ChangeRoleDialog } from "./ChangeRoleDialog";
import { FixStudentIdDialog } from "./FixStudentIdDialog";

type RoleFilter = "all" | UserRole;

const ROLE_FILTER_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "student", label: "Students" },
  { value: "librarian", label: "Librarians" },
  { value: "admin", label: "Admins" },
];

function RolePill({ role }: { role: UserRole }) {
  const styles: Record<UserRole, { bg: string; ink: string }> = {
    admin: { bg: "var(--status-borrowed-bg)", ink: "var(--status-borrowed-ink)" },
    librarian: { bg: "var(--status-requested-bg)", ink: "var(--status-requested-ink)" },
    student: { bg: "var(--status-neutral-bg)", ink: "var(--status-neutral-ink)" },
  };
  const pair = styles[role];
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize"
      style={{ backgroundColor: pair.bg, color: pair.ink }}
    >
      {role}
    </span>
  );
}

/**
 * Shared staff account directory (POST /accounts/search).
 * - Librarians: see student accounts only and can fix Student IDs with a logged reason.
 * - Admins: see all accounts, filter by role (loading all pages first per API guide),
 *   fix Student IDs on student rows, and change roles on other accounts with confirmation.
 */
export function AccountsView() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  const [queryInput, setQueryInput] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [result, setResult] = useState<AccountPage | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [fixIdTarget, setFixIdTarget] = useState<AccountOut | null>(null);
  const [roleTarget, setRoleTarget] = useState<AccountOut | null>(null);

  const activeFilter: RoleFilter = isAdmin ? roleFilter : "all";
  const requestKey = `${appliedQ}|${activeFilter}|${page}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  const triggerReload = useCallback(async () => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      try {
        if (isAdmin && activeFilter !== "all") {
          const all = await searchAllAccounts(appliedQ, { signal: controller.signal });
          if (cancelled) return;
          const filtered = all.filter((account) => account.role === activeFilter);
          const total = filtered.length;
          const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE));
          const safePage = Math.min(page, totalPages);
          const start = (safePage - 1) * DEFAULT_PAGE_SIZE;
          setResult({
            items: filtered.slice(start, start + DEFAULT_PAGE_SIZE),
            total,
            page: safePage,
            page_size: DEFAULT_PAGE_SIZE,
          });
        } else {
          const data = await searchAccounts(
            { q: appliedQ, page, page_size: DEFAULT_PAGE_SIZE },
            { signal: controller.signal },
          );
          if (cancelled) return;
          setResult(data);
        }
        setErrorText(null);
        setLoadedKey(requestKey);
      } catch (error) {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }
        setErrorText(isApiError(error) ? error.detail : "Could not load accounts right now.");
        setLoadedKey(requestKey);
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isAdmin, activeFilter, appliedQ, page, requestKey]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedQ(queryInput.trim());
    setPage(1);
  }

  function handleReset() {
    setQueryInput("");
    setAppliedQ("");
    setRoleFilter("all");
    setPage(1);
  }

  const hasFilters = Boolean(appliedQ || (isAdmin && roleFilter !== "all"));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
            {isAdmin ? "Manage Accounts" : "Student Accounts"}
          </h1>
          {result ? (
            <p className="tabular text-sm text-[var(--ink-muted)]" role="status">
              {result.total} {result.total === 1 ? "account" : "accounts"}
              {loading ? " · updating..." : ""}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void triggerReload()}
            aria-label="Refresh accounts"
            title="Refresh"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--panel-stone)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)] disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
          {isAdmin ? (
            <Link
              href="/admin/changes"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Change Log
            </Link>
          ) : null}
        </div>
      </div>

      {/* Search & Admin Role Filter */}
      <div className="space-y-3">
        <search>
          <form
            onSubmit={handleSearchSubmit}
            aria-label="Search accounts"
            className="surface-card flex flex-col gap-2 p-2 sm:flex-row sm:items-center sm:gap-1.5"
          >
            <div className="relative min-w-0 flex-1">
              <label htmlFor="accounts-search-q" className="visually-hidden">
                Search by name, email, or Student ID
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                id="accounts-search-q"
                type="search"
                maxLength={MAX_TEXT_LENGTH}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={
                  isAdmin
                    ? "Search name, @dnsc.edu.ph email, or Student ID..."
                    : "Search student name, email, or Student ID..."
                }
                className="min-h-10 w-full rounded-lg bg-transparent py-2 pr-3 pl-9 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] md:text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-1.5 sm:shrink-0">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={handleReset}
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
          </form>
        </search>

        {isAdmin ? (
          <div className="inline-flex flex-wrap rounded-xl bg-[var(--panel-stone)] p-1">
            {ROLE_FILTER_OPTIONS.map((option) => {
              const pressed = roleFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => {
                    setRoleFilter(option.value);
                    setPage(1);
                  }}
                  className={`inline-flex min-h-9 items-center rounded-lg px-3.5 text-sm font-semibold transition-all ${
                    pressed
                      ? "bg-[var(--plate-elevated)] text-[var(--ink-primary)] shadow-xs"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}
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
          title="No matching accounts"
          description={
            hasFilters
              ? "Try a shorter name, email fragment, or Student ID, or clear the role filter."
              : "Signed-in DNSC accounts appear here automatically after first login."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : result ? (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="accounts-table-caption"
            className="ledger-table-region"
          >
            <table className="ledger-table">
              <caption id="accounts-table-caption" className="visually-hidden">
                {isAdmin ? "All DNSC library accounts" : "DNSC student accounts"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Role</th>
                  <th scope="col">Student ID</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((account) => {
                  const isOwnAccount = account.user_id === profile?.user_id;
                  const canFixId = account.role === "student";
                  const canChangeRole = isAdmin && !isOwnAccount;

                  return (
                    <tr key={account.user_id}>
                      <th scope="row" className="min-w-[15rem] font-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--ink-primary)] capitalize">
                            {account.name || "Unnamed account"}
                          </span>
                          {isOwnAccount ? (
                            <span className="rounded-full bg-[var(--panel-stone)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                          {account.email}
                        </p>
                      </th>
                      <td>
                        <RolePill role={account.role} />
                      </td>
                      <td className="tabular font-mono text-xs text-[var(--ink-secondary)]">
                        {account.role === "student" ? (
                          account.student_id || (
                            <span className="text-[var(--ink-muted)]">Not set</span>
                          )
                        ) : (
                          <span className="text-[var(--ink-muted)]">—</span>
                        )}
                      </td>
                      <td>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                          style={{
                            backgroundColor: account.is_active
                              ? "var(--status-available-bg)"
                              : "var(--status-danger-bg)",
                            color: account.is_active
                              ? "var(--status-available-ink)"
                              : "var(--status-danger-ink)",
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: account.is_active
                                ? "var(--status-available-dot)"
                                : "var(--status-danger-dot)",
                            }}
                          />
                          {account.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canFixId ? (
                            <button
                              type="button"
                              onClick={() => setFixIdTarget(account)}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--panel-stone)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone-hover)]"
                            >
                              <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
                              Fix Student ID
                            </button>
                          ) : null}

                          {canChangeRole ? (
                            <button
                              type="button"
                              onClick={() => setRoleTarget(account)}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--shell-forest)] px-2.5 text-xs font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
                            >
                              <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
                              Change Role
                            </button>
                          ) : null}

                          {!canFixId && !canChangeRole ? (
                            <span className="text-xs text-[var(--ink-muted)]">—</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      <FixStudentIdDialog
        account={fixIdTarget}
        onClose={() => setFixIdTarget(null)}
        onSuccess={triggerReload}
      />

      {isAdmin ? (
        <ChangeRoleDialog
          account={roleTarget}
          onClose={() => setRoleTarget(null)}
          onSuccess={triggerReload}
        />
      ) : null}
    </div>
  );
}
