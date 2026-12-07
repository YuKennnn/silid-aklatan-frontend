"use client";

import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { createBook, updateBook } from "@/lib/api/books";
import { isApiError } from "@/lib/api/errors";
import { MAX_TEXT_LENGTH, SUBJECTS } from "@/lib/constants";
import type { Book } from "@/lib/types";
import { buildBookPatchPayload, validateBookCreateForm } from "@/lib/validation";

interface BookFormDialogProps {
  open: boolean;
  editingBook: Book | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

interface BookFormBodyProps {
  editingBook: Book | null;
  submitting: boolean;
  setSubmitting: (busy: boolean) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function BookFormBody({
  editingBook,
  submitting,
  setSubmitting,
  onClose,
  onSaved,
}: BookFormBodyProps) {
  const { notifySuccess, notifyError } = useToast();
  const [title, setTitle] = useState(editingBook?.title ?? "");
  const [author, setAuthor] = useState(editingBook?.author ?? "");
  const [subject, setSubject] = useState<string>(editingBook?.subject ?? SUBJECTS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});

    if (editingBook) {
      const { errors: validationErrors, payload } = buildBookPatchPayload(editingBook, {
        title,
        author,
        subject,
      });
      if (!payload) {
        setErrors(validationErrors);
        return;
      }

      setSubmitting(true);
      try {
        await updateBook(editingBook.id, payload);
        notifySuccess(`Updated "${payload.title ?? editingBook.title}".`);
        onClose();
        await onSaved();
      } catch (error) {
        if (isApiError(error)) {
          if (Object.keys(error.fieldErrors).length > 0) {
            setErrors(error.fieldErrors);
          } else if (error.status === 409) {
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
      return;
    }

    const { errors: validationErrors, payload } = validateBookCreateForm({
      title,
      author,
      subject,
    });
    if (!payload) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await createBook(payload);
      notifySuccess(`Added "${payload.title}" to the catalog (5 copies).`);
      onClose();
      await onSaved();
    } catch (error) {
      if (isApiError(error)) {
        if (Object.keys(error.fieldErrors).length > 0) {
          setErrors(error.fieldErrors);
        } else if (error.status === 409) {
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

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          htmlFor="book-form-title"
          className="block text-sm font-medium text-[var(--ink-primary)]"
        >
          Title
        </label>
        <input
          id="book-form-title"
          name="title"
          type="text"
          required
          maxLength={MAX_TEXT_LENGTH}
          autoFocus
          aria-invalid={errors.title ? "true" : undefined}
          aria-describedby={errors.title ? "book-form-title-error" : undefined}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
          }}
          className="field-input mt-1"
        />
        {errors.title ? (
          <p
            id="book-form-title-error"
            role="alert"
            className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
          >
            {errors.title}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="book-form-author"
          className="block text-sm font-medium text-[var(--ink-primary)]"
        >
          Author
        </label>
        <input
          id="book-form-author"
          name="author"
          type="text"
          required
          maxLength={MAX_TEXT_LENGTH}
          aria-invalid={errors.author ? "true" : undefined}
          aria-describedby={errors.author ? "book-form-author-error" : undefined}
          value={author}
          onChange={(e) => {
            setAuthor(e.target.value);
            if (errors.author) setErrors((prev) => ({ ...prev, author: "" }));
          }}
          className="field-input mt-1"
        />
        {errors.author ? (
          <p
            id="book-form-author-error"
            role="alert"
            className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
          >
            {errors.author}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="book-form-subject"
          className="block text-sm font-medium text-[var(--ink-primary)]"
        >
          Subject
        </label>
        <select
          id="book-form-subject"
          name="subject"
          required
          aria-invalid={errors.subject ? "true" : undefined}
          aria-describedby={errors.subject ? "book-form-subject-error" : undefined}
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (errors.subject) setErrors((prev) => ({ ...prev, subject: "" }));
          }}
          className="field-select mt-1"
        >
          {SUBJECTS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {errors.subject ? (
          <p
            id="book-form-subject-error"
            role="alert"
            className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
          >
            {errors.subject}
          </p>
        ) : null}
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
          {submitting ? "Saving..." : editingBook ? "Save changes" : "Add book"}
        </button>
      </div>
    </form>
  );
}

export function BookFormDialog({
  open,
  editingBook,
  onClose,
  onSaved,
}: BookFormDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  return (
    <ModalDialog
      open={open}
      title={editingBook ? `Edit book #${editingBook.id}` : "Add book"}
      description={
        editingBook
          ? "Only modified fields are saved. Title and author must be unique."
          : "Starts with 5 available copies."
      }
      onClose={onClose}
      preventDismiss={submitting}
    >
      {open ? (
        <BookFormBody
          key={editingBook ? `edit-${editingBook.id}` : "create-new"}
          editingBook={editingBook}
          submitting={submitting}
          setSubmitting={setSubmitting}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </ModalDialog>
  );
}
