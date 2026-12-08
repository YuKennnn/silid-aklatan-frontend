"use client";

import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { changeAccountRole } from "@/lib/api/accounts";
import { isApiError } from "@/lib/api/errors";
import { MAX_CHANGE_REASON_LENGTH, USER_ROLES } from "@/lib/constants";
import type { AccountOut, UserRole } from "@/lib/types";
import { cleanText, validateChangeReason } from "@/lib/validation";

interface ChangeRoleDialogProps {
  account: AccountOut | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  student: "Can browse catalog, request books, view borrowings, and use Book Assistant.",
  librarian: "Runs the circulation desk, walk-ins, catalog management, and Student ID fixes.",
  admin: "Manages accounts, changes roles, reads change log, and views catalog/requests read-only.",
};

const QUICK_REASONS = [
  "Assigned library circulation staff",
  "Promoted to system administrator",
  "Returned account to student role",
];

function ChangeRoleFormBody({
  account,
  submitting,
  setSubmitting,
  onClose,
  onSuccess,
}: {
  account: AccountOut;
  submitting: boolean;
  setSubmitting: (busy: boolean) => void;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const { notifySuccess, notifyError } = useToast();
  const defaultNextRole = USER_ROLES.find((r) => r !== account.role) ?? "librarian";

  const [role, setRole] = useState<UserRole>(defaultNextRole);
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const cleanedReason = cleanText(reason);

  function handleValidateStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (role === account.role) {
      nextErrors.role = "Choose a different role than the current role.";
    }
    const reasonError = validateChangeReason(reason);
    if (reasonError) {
      nextErrors.reason = reasonError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setConfirming(true);
  }

  async function handleConfirmedSave() {
    setSubmitting(true);
    setErrors({});
    try {
      await changeAccountRole(account.user_id, role, cleanedReason);
      notifySuccess(
        `Changed ${account.name || account.email} to ${role}. Ask them to reload for their new menu.`,
      );
      onClose();
      await onSuccess();
    } catch (error) {
      setConfirming(false);
      if (isApiError(error)) {
        if (Object.keys(error.fieldErrors).length > 0) {
          setErrors(error.fieldErrors);
        } else if (error.status === 409 || error.status === 404) {
          setErrors({ _form: error.detail });
        } else {
          notifyError(error);
        }
      } else {
        notifyError(error);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (confirming) {
    return (
      <div className="space-y-4">
        <div className="space-y-2 rounded-xl bg-[var(--canvas-vellum)] p-4 text-sm">
          <p className="font-semibold text-[var(--ink-primary)] capitalize">
            {account.name || "Unnamed account"}
          </p>
          <p className="font-mono text-xs text-[var(--ink-secondary)]">{account.email}</p>
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs font-semibold capitalize">
            <span className="rounded-full bg-[var(--panel-stone)] px-2.5 py-1 text-[var(--ink-secondary)]">
              {account.role}
            </span>
            <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="rounded-full bg-[var(--status-available-bg)] px-2.5 py-1 text-[var(--status-available-ink)]">
              {role}
            </span>
          </div>
          <p className="pt-1 text-xs text-[var(--ink-secondary)]">
            <span className="font-semibold text-[var(--ink-primary)]">Reason: </span>
            {cleanedReason}
          </p>
        </div>

        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
          The new role takes effect on their next request and is recorded in the change log. Ask the
          user to reload their browser to see their updated portal.
        </p>

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-[var(--seam-hairline)] pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirming(false)}
            className="inline-flex min-h-10 items-center rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)] disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            autoFocus
            disabled={submitting}
            onClick={() => void handleConfirmedSave()}
            className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {submitting ? "Updating..." : "Confirm role change"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleValidateStep} noValidate className="space-y-4">
      <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
        <p className="font-semibold text-[var(--ink-primary)] capitalize">
          {account.name || "Unnamed account"}
        </p>
        <p className="mt-0.5 font-mono text-xs text-[var(--ink-secondary)]">
          {account.email} · Current: <span className="capitalize">{account.role}</span>
        </p>
      </div>

      {errors._form ? (
        <div
          role="alert"
          className="rounded-lg bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-sm text-[var(--status-danger-ink)]"
        >
          {errors._form}
        </div>
      ) : null}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-[var(--ink-primary)]">New role</legend>
        <div className="space-y-2">
          {USER_ROLES.map((candidate) => {
            const isCurrent = candidate === account.role;
            const checked = role === candidate;
            return (
              <label
                key={candidate}
                className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                  isCurrent
                    ? "cursor-not-allowed border-[var(--seam-hairline)] bg-[var(--canvas-vellum)]/50 opacity-55"
                    : checked
                      ? "cursor-pointer border-[var(--shell-forest)] bg-[var(--status-available-bg)]/55"
                      : "cursor-pointer border-[var(--seam-hairline)] bg-[var(--plate-elevated)] hover:border-[var(--seam-strong)]"
                }`}
              >
                <input
                  type="radio"
                  name="target_role"
                  value={candidate}
                  disabled={isCurrent}
                  checked={checked}
                  onChange={() => {
                    setRole(candidate);
                    if (errors.role) setErrors((prev) => ({ ...prev, role: "" }));
                  }}
                  className="mt-1 h-4 w-4 shrink-0"
                />
                <div className="min-w-0">
                  <span className="font-semibold text-[var(--ink-primary)] capitalize">
                    {candidate}
                    {isCurrent ? " (current)" : ""}
                  </span>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    {ROLE_DESCRIPTIONS[candidate]}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
        {errors.role ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger-ink)]">
            {errors.role}
          </p>
        ) : null}
      </fieldset>

      {account.role === "student" ? (
        <p className="text-xs text-[var(--ink-muted)]">
          Students with active requested, ready, or borrowed books must close them before changing
          roles.
        </p>
      ) : null}

      <div>
        <div className="flex items-baseline justify-between">
          <label
            htmlFor="change-role-reason"
            className="text-sm font-medium text-[var(--ink-primary)]"
          >
            Reason
          </label>
          <span className="tabular font-mono text-xs text-[var(--ink-muted)]">
            {reason.length}/{MAX_CHANGE_REASON_LENGTH}
          </span>
        </div>
        <textarea
          id="change-role-reason"
          name="reason"
          rows={2}
          required
          maxLength={MAX_CHANGE_REASON_LENGTH}
          aria-invalid={errors.reason ? "true" : undefined}
          aria-describedby={errors.reason ? "change-role-reason-error" : undefined}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (errors.reason && validateChangeReason(e.target.value) === null) {
              setErrors((prev) => ({ ...prev, reason: "" }));
            }
          }}
          placeholder="Explain why this role is changing (3–200 chars)..."
          className="field-textarea mt-1"
        />
        {errors.reason ? (
          <p
            id="change-role-reason-error"
            role="alert"
            className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
          >
            {errors.reason}
          </p>
        ) : null}

        <div className="mt-2 flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setReason(preset);
                setErrors((prev) => ({ ...prev, reason: "" }));
              }}
              className="rounded-full bg-[var(--panel-stone)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2.5 border-t border-[var(--seam-hairline)] pt-4">
        <button
          type="button"
          disabled={submitting}
          onClick={onClose}
          className="inline-flex min-h-10 items-center rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-5 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)] disabled:opacity-60"
        >
          Review change
        </button>
      </div>
    </form>
  );
}

export function ChangeRoleDialog({ account, onClose, onSuccess }: ChangeRoleDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  return (
    <ModalDialog
      open={account !== null}
      title="Change account role"
      description="Assign a new role. Confirmation is required before saving to the change log."
      onClose={onClose}
      preventDismiss={submitting}
    >
      {account ? (
        <ChangeRoleFormBody
          key={account.user_id}
          account={account}
          submitting={submitting}
          setSubmitting={setSubmitting}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      ) : null}
    </ModalDialog>
  );
}
