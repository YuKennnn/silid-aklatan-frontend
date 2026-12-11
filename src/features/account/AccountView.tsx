"use client";

import {
  Activity,
  CheckCircle2,
  IdCard,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { useAuth } from "@/features/auth/AuthProvider";
import { getDatabaseHealth, getServerHealth } from "@/lib/api/health";
import { formatManilaDateTime } from "@/lib/date";

type ServiceCheckState = "idle" | "checking" | "ok" | "error";

interface ServiceStatus {
  api: ServiceCheckState;
  db: ServiceCheckState;
  checkedAt: string | null;
}

export function AccountView() {
  const { profile, session, refreshProfile, signOut } = useAuth();
  const { notifySuccess, notifyError } = useToast();

  const [syncingProfile, setSyncingProfile] = useState(false);
  const [localConfirmOpen, setLocalConfirmOpen] = useState(false);
  const [signingOutLocal, setSigningOutLocal] = useState(false);
  const [globalConfirmOpen, setGlobalConfirmOpen] = useState(false);
  const [signingOutGlobal, setSigningOutGlobal] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus>({
    api: "idle",
    db: "idle",
    checkedAt: null,
  });

  if (!profile) {
    return null;
  }

  const isStaff = profile.role === "librarian" || profile.role === "admin";
  const provider = session?.user?.app_metadata?.provider;
  const authMethodLabel =
    provider === "google" ? "Google (@dnsc.edu.ph)" : "Email & password (local demo)";
  const sessionExpiryIso =
    typeof session?.expires_at === "number"
      ? new Date(session.expires_at * 1000).toISOString()
      : null;

  async function handleSyncProfile() {
    setSyncingProfile(true);
    try {
      const updated = await refreshProfile();
      if (updated) {
        notifySuccess("Account details synced from the library server.");
      }
    } catch (error) {
      notifyError(error, "Could not sync your profile right now.");
    } finally {
      setSyncingProfile(false);
    }
  }

  async function handleSignOutLocal() {
    setSigningOutLocal(true);
    try {
      await signOut("local");
    } finally {
      setSigningOutLocal(false);
      setLocalConfirmOpen(false);
    }
  }

  async function handleSignOutGlobal() {
    setSigningOutGlobal(true);
    try {
      await signOut("global");
    } finally {
      setSigningOutGlobal(false);
      setGlobalConfirmOpen(false);
    }
  }

  async function handleCheckServices() {
    setServiceStatus((prev) => ({ ...prev, api: "checking", db: "checking" }));
    const [apiRes, dbRes] = await Promise.allSettled([getServerHealth(), getDatabaseHealth()]);
    setServiceStatus({
      api: apiRes.status === "fulfilled" && apiRes.value.status === "ok" ? "ok" : "error",
      db: dbRes.status === "fulfilled" && dbRes.value.status === "ok" ? "ok" : "error",
      checkedAt: new Date().toISOString(),
    });
  }

  function renderStatusPill(state: ServiceCheckState, okText: string, failText: string) {
    if (state === "idle") {
      return (
        <span className="inline-flex items-center rounded-full bg-[var(--status-neutral-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-neutral-ink)]">
          Not checked
        </span>
      );
    }
    if (state === "checking") {
      return (
        <span className="inline-flex items-center rounded-full bg-[var(--status-requested-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-requested-ink)]">
          Checking...
        </span>
      );
    }
    if (state === "ok") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-available-ink)]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {okText}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-danger-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-danger-ink)]">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {failText}
      </span>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
          {isStaff ? "Account & System" : "Account & Session"}
        </h1>
        <button
          type="button"
          disabled={syncingProfile}
          onClick={() => void handleSyncProfile()}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--panel-stone)] px-3.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone-hover)] disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {syncingProfile ? "Syncing..." : "Sync profile"}
        </button>
      </div>

      {/* Verified Library Identity */}
      <section aria-labelledby="identity-heading" className="surface-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--seam-hairline)] pb-4">
          <h2
            id="identity-heading"
            className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
          >
            Library identity
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-available-bg)] px-3 py-0.5 text-xs font-semibold text-[var(--status-available-ink)] capitalize">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {profile.role}
          </span>
        </div>

        <dl className="divide-y divide-[var(--seam-hairline)] text-sm">
          <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Name</dt>
            <dd className="font-medium text-[var(--ink-primary)] capitalize">
              {profile.name || "Not provided by Google profile"}
            </dd>
          </div>
          <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">School email</dt>
            <dd className="font-mono text-[13px] break-all text-[var(--ink-primary)]">
              {profile.email}
            </dd>
          </div>
          {profile.role === "student" ? (
            <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
              <dt className="text-[var(--ink-muted)]">Student ID</dt>
              <dd className="space-y-2">
                {profile.student_id ? (
                  <>
                    <p className="tabular font-mono font-semibold text-[var(--ink-primary)]">
                      {profile.student_id}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Permanently linked to your account. Contact a librarian or administrator if a
                      correction is needed.
                    </p>
                  </>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[var(--status-borrowed-ink)]">
                      Not saved yet — required before requesting books.
                    </span>
                    <Link
                      href="/onboarding/student-id"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Student ID
                    </Link>
                  </div>
                )}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      {/* Active Session & Shared Computer Hygiene */}
      <section aria-labelledby="session-heading" className="surface-card p-6">
        <div className="border-b border-[var(--seam-hairline)] pb-4">
          <h2
            id="session-heading"
            className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
          >
            Session &amp; security
          </h2>
        </div>

        <dl className="divide-y divide-[var(--seam-hairline)] text-sm">
          <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Sign-in method</dt>
            <dd className="font-medium text-[var(--ink-primary)]">{authMethodLabel}</dd>
          </div>
          <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Token refresh</dt>
            <dd className="tabular text-[var(--ink-primary)]">
              {sessionExpiryIso
                ? `Current access token valid until ${formatManilaDateTime(sessionExpiryIso)} (PH)`
                : "Managed automatically by Supabase Auth"}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[var(--canvas-vellum)] px-4 py-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-borrowed-ink)]"
            aria-hidden="true"
          />
          <p>
            On shared campus computers, always sign out before leaving the desk. Signing out of all
            devices revokes refresh sessions immediately; any previously issued access token expires
            automatically on schedule.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={signingOutLocal || signingOutGlobal}
            onClick={() => setLocalConfirmOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)] disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out this device
          </button>

          <button
            type="button"
            disabled={signingOutLocal || signingOutGlobal}
            onClick={() => setGlobalConfirmOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--status-danger-bg)] px-4 text-sm font-semibold text-[var(--status-danger-ink)] transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out all devices
          </button>
        </div>
      </section>

      {/* Live On-Demand Backend Health Check */}
      <section aria-labelledby="service-heading" className="surface-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--seam-hairline)] pb-4">
          <div>
            <h2
              id="service-heading"
              className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
            >
              Library server status
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Check connectivity or wake the server after idle sleep.
            </p>
          </div>
          <button
            type="button"
            disabled={serviceStatus.api === "checking"}
            onClick={() => void handleCheckServices()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)] disabled:opacity-60"
          >
            <Activity className="h-4 w-4" aria-hidden="true" />
            {serviceStatus.api === "checking" ? "Checking..." : "Check status"}
          </button>
        </div>

        <dl className="divide-y divide-[var(--seam-hairline)] text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
            <dt className="text-[var(--ink-secondary)]">API server</dt>
            <dd>{renderStatusPill(serviceStatus.api, "Online", "Unavailable")}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
            <dt className="text-[var(--ink-secondary)]">Catalog database</dt>
            <dd>{renderStatusPill(serviceStatus.db, "Connected", "Unavailable")}</dd>
          </div>
        </dl>

        {serviceStatus.checkedAt ? (
          <p className="tabular mt-2 text-xs text-[var(--ink-muted)]" role="status">
            Last checked {formatManilaDateTime(serviceStatus.checkedAt)} (PH)
          </p>
        ) : null}
      </section>

      <ConfirmDialog
        open={localConfirmOpen}
        title="Sign out of this device?"
        description="You will need to sign in again with your @dnsc.edu.ph Google account on this browser."
        confirmLabel="Sign out"
        loadingLabel="Signing out..."
        cancelLabel="Stay signed in"
        variant="danger"
        isLoading={signingOutLocal}
        onConfirm={() => void handleSignOutLocal()}
        onClose={() => setLocalConfirmOpen(false)}
      />

      <ConfirmDialog
        open={globalConfirmOpen}
        title="Sign out of all devices?"
        description="This revokes your active Silid Aklatan sessions on this browser and any other device where you signed in. You will need to sign in with Google again."
        confirmLabel="Sign out all devices"
        loadingLabel="Signing out..."
        cancelLabel="Cancel"
        variant="danger"
        isLoading={signingOutGlobal}
        onConfirm={() => void handleSignOutGlobal()}
        onClose={() => setGlobalConfirmOpen(false)}
      />
    </div>
  );
}
