"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  preventDismiss?: boolean;
  children: ReactNode;
}

/**
 * Native <dialog> modal wrapper using showModal() so the browser manages
 * top-layer stacking, inert background, Escape dismissal, and focus restoration.
 */
export function ModalDialog({
  open,
  title,
  description,
  onClose,
  preventDismiss = false,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  function isOutside(clientX: number, clientY: number): boolean {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className="archival-dialog"
      onCancel={(event) => {
        event.preventDefault();
        if (!preventDismiss) {
          onClose();
        }
      }}
      onPointerDown={(event) => {
        pressedOutsideRef.current = isOutside(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        if (!preventDismiss && pressedOutsideRef.current && isOutside(event.clientX, event.clientY)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--seam-hairline)] px-6 py-4">
        <div className="min-w-0">
          <h2
            id={titleId}
            className="font-serif text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            {title}
          </h2>
          {description ? (
            <p id={descId} className="mt-1 text-sm text-[var(--ink-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          disabled={preventDismiss}
          onClick={onClose}
          aria-label="Close dialog"
          className="-mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--panel-stone)] hover:text-[var(--ink-primary)] disabled:opacity-40"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  loadingLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  isLoading?: boolean;
  details?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirmation dialog focusing the safe Cancel action first on destructive variants. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  loadingLabel = "Working...",
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
  details,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <ModalDialog
      open={open}
      title={title}
      description={description}
      onClose={onClose}
      preventDismiss={isLoading}
    >
      {details ? <div className="mb-5">{details}</div> : null}
      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
        <button
          type="button"
          autoFocus={variant === "danger"}
          disabled={isLoading}
          onClick={onClose}
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)] disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          autoFocus={variant !== "danger"}
          disabled={isLoading}
          onClick={onConfirm}
          className="inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:opacity-92 disabled:opacity-60"
          style={{
            backgroundColor:
              variant === "danger" ? "var(--accent-primary)" : "var(--shell-forest)",
          }}
        >
          {isLoading ? loadingLabel : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
