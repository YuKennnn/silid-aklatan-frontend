"use client";

import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { fixAccountStudentId } from "@/lib/api/accounts";
import { isApiError } from "@/lib/api/errors";
import { MAX_CHANGE_REASON_LENGTH } from "@/lib/constants";
import type { AccountOut } from "@/lib/types";
import {
  cleanText,
  normalizeStudentId,
  validateChangeReason,
  validateStudentId,
} from "@/lib/validation";

interface FixStudentIdDialogProps {
  account: AccountOut | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

const QUICK_REASONS = [
  "Typo at sign-up",
  "Verified against DNSC ID card",
  "Missing Student ID on account",
];

function FixStudentIdFormBody({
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
  const [studentId, setStudentId] = useState(account.student_id ?? "");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const normalizedId = normalizeStudentId(studentId);
  const cleanedReason = cleanText(reason);

  function handleValidateStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    const idError = validateStudentId(studentId);
    if (idError) {
      nextErrors.student_id = idError;
    } else if (account.student_id && normalizedId === account.student_id) {
      nextErrors.student_id = "Enter a different Student ID than the current value.";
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
      await fixAccountStudentId(account.user_id, normalizedId, cleanedReason);
      notifySuccess(`Updated Student ID for ${account.name || account.email} to ${normalizedId}.`);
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
            {account.name || "Unnamed student"}
          </p>
          <p className="font-mono text-xs text-[var(--ink-secondary)]">{account.email}</p>
          <div className="flex flex-wrap items-center gap-2 pt-2 font-mono text-sm">
            <span className="tabular rounded-md bg-[var(--panel-stone)] px-2.5 py-1 text-[var(--ink-secondary)]">
              {account.student_id || "None"}
            </span>
            <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="tabular rounded-md bg-[var(--status-available-bg)] px-2.5 py-1 font-semibold text-[var(--status-available-ink)]">
              {normalizedId}
            </span>
          </div>
          <p className="pt-1 text-xs text-[var(--ink-secondary)]">
            <span className="font-semibold text-[var(--ink-primary)]">Reason: </span>
            {cleanedReason}
          </p>
        </div>

        <p className="text-xs text-[var(--ink-muted)]">
          This correction and your reason are recorded permanently in the admin change log.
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
            {submitting ? "Saving..." : "Confirm Student ID fix"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleValidateStep} noValidate className="space-y-4">
      <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
        <p className="font-semibold text-[var(--ink-primary)] capitalize">
          {account.name || "Unnamed student"}
        </p>
        <p className="mt-0.5 font-mono text-xs text-[var(--ink-secondary)]">
          {account.email}
          {account.student_id ? ` · Current: ${account.student_id}` : " · No ID saved yet"}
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

      <div>
        <label
          htmlFor="fix-student-id-input"
          className="block text-sm font-medium text-[var(--ink-primary)]"
        >
          New Student ID
        </label>
        <input
          id="fix-student-id-input"
          name="student_id"
          type="text"
          required
          minLength={4}
          maxLength={20}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={errors.student_id ? "true" : undefined}
          aria-describedby={errors.student_id ? "fix-id-hint fix-id-error" : "fix-id-hint"}
          value={studentId}
          onChange={(e) => {
            setStudentId(e.target.value);
            if (errors.student_id) setErrors((prev) => ({ ...prev, student_id: "" }));
          }}
          placeholder="2023-00123"
          className="field-input tabular mt-1 font-mono"
        />
        <p id="fix-id-hint" className="mt-1 text-xs text-[var(--ink-muted)]">
          Number printed on the student&apos;s DNSC ID card (4–20 digits and dashes).
        </p>
        {errors.student_id ? (
          <p
            id="fix-id-error"
            role="alert"
            className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
          >
            {errors.student_id}
          </p>
        ) : null}
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label
            htmlFor="fix-id-reason-input"
            className="text-sm font-medium text-[var(--ink-primary)]"
          >
            Reason
          </label>
          <span className="tabular font-mono text-xs text-[var(--ink-muted)]">
            {reason.length}/{MAX_CHANGE_REASON_LENGTH}
          </span>
        </div>
        <textarea
          id="fix-id-reason-input"
          name="reason"
          rows={2}
          required
          maxLength={MAX_CHANGE_REASON_LENGTH}
          aria-invalid={errors.reason ? "true" : undefined}
          aria-describedby={errors.reason ? "fix-id-reason-error" : undefined}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (errors.reason && validateChangeReason(e.target.value) === null) {
              setErrors((prev) => ({ ...prev, reason: "" }));
            }
          }}
          placeholder="Explain why this Student ID is being updated (3–200 chars)..."
          className="field-textarea mt-1"
        />
        {errors.reason ? (
          <p
            id="fix-id-reason-error"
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

export function FixStudentIdDialog({ account, onClose, onSuccess }: FixStudentIdDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  return (
    <ModalDialog
      open={account !== null}
      title="Fix Student ID"
      description="Correct a student's ID number. Every change is saved to the change log."
      onClose={onClose}
      preventDismiss={submitting}
    >
      {account ? (
        <FixStudentIdFormBody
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
