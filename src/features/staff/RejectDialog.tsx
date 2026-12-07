"use client";

import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { isApiError } from "@/lib/api/errors";
import { rejectBorrowRequest } from "@/lib/api/staff";
import { MAX_TEXT_LENGTH } from "@/lib/constants";
import type { StaffBorrowRecord } from "@/lib/types";
import { cleanText, validateReason } from "@/lib/validation";

interface RejectDialogProps {
  record: StaffBorrowRecord | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

const QUICK_REASONS = [
  "Copy currently under repair",
  "Book missing from shelf",
  "Duplicate or invalid request",
];

export function RejectDialog({ record, onClose, onSuccess }: RejectDialogProps) {
  const { notifySuccess, notifyError } = useToast();
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resetAndClose() {
    setReason("");
    setFieldError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record) return;

    const validationError = validateReason(reason);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    setFieldError(null);
    setSubmitting(true);
    try {
      await rejectBorrowRequest(record.id, cleanText(reason));
      notifySuccess(`Rejected request #${record.id} for "${record.book.title}".`);
      setReason("");
      onClose();
      await onSuccess();
    } catch (error) {
      if (isApiError(error) && error.fieldErrors.reason) {
        setFieldError(error.fieldErrors.reason);
      } else {
        notifyError(error);
        if (isApiError(error) && error.status === 409) {
          onClose();
          await onSuccess();
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={record !== null}
      title="Reject borrow request"
      description="The student will see this reason in My Borrowings."
      onClose={resetAndClose}
      preventDismiss={submitting}
    >
      {record ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
            <p className="font-serif font-semibold text-[var(--ink-primary)]">
              {record.book.title}
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              <span className="capitalize">{record.student.name || "Unnamed"}</span>
              {record.student.student_id ? (
                <span className="tabular font-mono"> · {record.student.student_id}</span>
              ) : null}
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="reject-reason-input"
                className="text-sm font-medium text-[var(--ink-primary)]"
              >
                Reason
              </label>
              <span className="tabular font-mono text-xs text-[var(--ink-muted)]">
                {reason.length}/{MAX_TEXT_LENGTH}
              </span>
            </div>
            <textarea
              id="reject-reason-input"
              name="reason"
              rows={3}
              required
              maxLength={MAX_TEXT_LENGTH}
              autoFocus
              aria-invalid={fieldError ? "true" : undefined}
              aria-describedby={fieldError ? "reject-reason-error" : undefined}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldError && validateReason(e.target.value) === null) {
                  setFieldError(null);
                }
              }}
              placeholder="Explain why this request cannot be fulfilled..."
              className="field-textarea mt-1.5"
            />
            {fieldError ? (
              <p
                id="reject-reason-error"
                role="alert"
                className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
              >
                {fieldError}
              </p>
            ) : null}

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setFieldError(null);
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
              onClick={resetAndClose}
              className="inline-flex min-h-10 items-center rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {submitting ? "Rejecting..." : "Reject request"}
            </button>
          </div>
        </form>
      ) : null}
    </ModalDialog>
  );
}
