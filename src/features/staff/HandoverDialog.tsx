"use client";

import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { isApiError } from "@/lib/api/errors";
import { handoverBorrowRequest } from "@/lib/api/staff";
import { addCalendarDays, formatPlainCalendarDate, getDueDateBounds } from "@/lib/date";
import type { StaffBorrowRecord } from "@/lib/types";
import { validateDueDate } from "@/lib/validation";

interface HandoverDialogProps {
  record: StaffBorrowRecord | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function HandoverDialog({ record, onClose, onSuccess }: HandoverDialogProps) {
  const { notifySuccess, notifyError } = useToast();
  const bounds = getDueDateBounds();

  const [dueDate, setDueDate] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resetAndClose() {
    setDueDate("");
    setFieldError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record) return;

    const validationError = validateDueDate(dueDate);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    setFieldError(null);
    setSubmitting(true);
    try {
      const updated = await handoverBorrowRequest(record.id, dueDate || undefined);
      notifySuccess(`Handed over "${updated.book.title}" (#${updated.id}).`);
      setDueDate("");
      onClose();
      await onSuccess();
    } catch (error) {
      if (isApiError(error) && error.fieldErrors.due_date) {
        setFieldError(error.fieldErrors.due_date);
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
      title="Hand over book"
      description="Confirm release of the copy to the student."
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
            <label
              htmlFor="handover-due-date"
              className="block text-sm font-medium text-[var(--ink-primary)]"
            >
              Due date <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
            </label>
            <input
              id="handover-due-date"
              name="due_date"
              type="date"
              min={bounds.min}
              max={bounds.max}
              aria-invalid={fieldError ? "true" : undefined}
              aria-describedby={
                fieldError ? "handover-due-hint handover-due-error" : "handover-due-hint"
              }
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (fieldError) setFieldError(null);
              }}
              className="field-input tabular mt-1.5 font-mono"
            />
            <p id="handover-due-hint" className="mt-1.5 text-xs text-[var(--ink-muted)]">
              Blank defaults to{" "}
              <span className="font-medium text-[var(--ink-primary)]">
                {formatPlainCalendarDate(bounds.defaultDue)}
              </span>{" "}
              (7 days, 11:59 PM PH).
            </p>
            {fieldError ? (
              <p
                id="handover-due-error"
                role="alert"
                className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
              >
                {fieldError}
              </p>
            ) : null}

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDueDate("");
                  setFieldError(null);
                }}
                className="rounded-full bg-[var(--panel-stone)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
              >
                Default (7d)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDueDate(addCalendarDays(bounds.min, 3));
                  setFieldError(null);
                }}
                className="rounded-full bg-[var(--panel-stone)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
              >
                3 days
              </button>
              <button
                type="button"
                onClick={() => {
                  setDueDate(addCalendarDays(bounds.min, 14));
                  setFieldError(null);
                }}
                className="rounded-full bg-[var(--panel-stone)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
              >
                14 days
              </button>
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
              autoFocus
              disabled={submitting}
              className="inline-flex min-h-10 items-center rounded-lg bg-[var(--shell-forest)] px-5 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)] disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Confirm handover"}
            </button>
          </div>
        </form>
      ) : null}
    </ModalDialog>
  );
}
