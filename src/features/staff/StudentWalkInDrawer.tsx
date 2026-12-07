"use client";

import { AlertCircle, BookPlus, Check, Search, UserCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ConfirmDialog";
import { AvailabilityBadge, OverdueBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { searchBooks } from "@/lib/api/books";
import { isApiError } from "@/lib/api/errors";
import { createWalkInBorrow, findStudentById } from "@/lib/api/staff";
import { MAX_HELD_BOOKS } from "@/lib/constants";
import { formatManilaDateTime, formatPlainCalendarDate, getDueDateBounds } from "@/lib/date";
import type { Book, StudentFound } from "@/lib/types";
import { normalizeStudentId, validateDueDate, validateStudentId } from "@/lib/validation";

interface StudentWalkInDialogProps {
  open: boolean;
  onClose: () => void;
  onDeskChanged: () => Promise<void>;
}

/**
 * Desk Student Lookup + Walk-In Borrow modal.
 * Uses POST /students/find so student_id is never placed in any URL or history entry.
 */
export function StudentWalkInDialog({
  open,
  onClose,
  onDeskChanged,
}: StudentWalkInDialogProps) {
  const { notifySuccess, notifyInfo, notifyError } = useToast();
  const bounds = getDueDateBounds();

  const [studentIdInput, setStudentIdInput] = useState("");
  const [studentError, setStudentError] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const [student, setStudent] = useState<StudentFound | null>(null);

  const [bookQuery, setBookQuery] = useState("");
  const [searchingBooks, setSearchingBooks] = useState(false);
  const [bookMatches, setBookMatches] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [dueDate, setDueDate] = useState("");
  const [dueError, setDueError] = useState<string | null>(null);
  const [recordingWalkIn, setRecordingWalkIn] = useState(false);

  async function lookupStudent(rawId: string) {
    const validationError = validateStudentId(rawId);
    if (validationError) {
      setStudentError(validationError);
      return;
    }

    setStudentError(null);
    setFinding(true);
    try {
      const found = await findStudentById(normalizeStudentId(rawId));
      setStudent(found);
    } catch (error) {
      setStudent(null);
      setStudentError(isApiError(error) ? error.detail : "Student lookup failed.");
    } finally {
      setFinding(false);
    }
  }

  function handleFindSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookupStudent(studentIdInput);
  }

  async function handleBookSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchingBooks(true);
    try {
      const page = await searchBooks({
        q: bookQuery,
        available_only: false,
        page: 1,
        page_size: 8,
      });
      setBookMatches(page.items.filter((b) => !b.is_retired));
    } catch (error) {
      notifyError(error);
    } finally {
      setSearchingBooks(false);
    }
  }

  async function handleRecordWalkIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!student?.student_id || !selectedBook) return;

    const validationError = validateDueDate(dueDate);
    if (validationError) {
      setDueError(validationError);
      return;
    }

    setDueError(null);
    setRecordingWalkIn(true);
    try {
      const result = await createWalkInBorrow({
        student_id: student.student_id,
        book_id: selectedBook.id,
        due_date: dueDate || undefined,
      });

      if (result.promotedExistingRequest) {
        notifyInfo(
          `Existing waiting request #${result.record.id} for "${result.record.book.title}" was handed over.`,
        );
      } else {
        notifySuccess(
          `Walk-in borrow recorded (#${result.record.id}) for "${result.record.book.title}".`,
        );
      }

      setSelectedBook(null);
      setDueDate("");
      await Promise.all([lookupStudent(student.student_id), onDeskChanged()]);
    } catch (error) {
      notifyError(error);
    } finally {
      setRecordingWalkIn(false);
    }
  }

  const hasOverdue = student?.records.some((r) => r.is_overdue) ?? false;

  return (
    <ModalDialog
      open={open}
      title="Find student & walk-in borrow"
      description="Enter an exact Student ID to view holdings or issue a book at the counter."
      onClose={onClose}
      preventDismiss={recordingWalkIn}
    >
      <div className="space-y-5">
        {/* Step 1: Student Lookup (POST /students/find) */}
        <form onSubmit={handleFindSubmit} noValidate className="space-y-2">
          <label
            htmlFor="desk-student-id"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Student ID
          </label>
          <div className="flex gap-2">
            <input
              id="desk-student-id"
              name="student_id"
              type="text"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={studentIdInput}
              onChange={(e) => {
                setStudentIdInput(e.target.value);
                if (studentError) setStudentError(null);
              }}
              placeholder="2023-00123"
              className="field-input tabular font-mono"
            />
            <button
              type="submit"
              disabled={finding}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)] disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {finding ? "Finding..." : "Find"}
            </button>
          </div>
          {studentError ? (
            <p role="alert" className="text-xs font-medium text-[var(--status-danger-ink)]">
              {studentError}
            </p>
          ) : null}
        </form>

        {/* Student Result */}
        {student ? (
          <div className="space-y-5 border-t border-[var(--seam-hairline)] pt-5">
            <div className="rounded-xl bg-[var(--canvas-vellum)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                  <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)] capitalize">
                    {student.name || "Unnamed student"}
                  </h2>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: student.is_active
                      ? "var(--status-available-bg)"
                      : "var(--status-danger-bg)",
                    color: student.is_active
                      ? "var(--status-available-ink)"
                      : "var(--status-danger-ink)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: student.is_active
                        ? "var(--status-available-dot)"
                        : "var(--status-danger-dot)",
                    }}
                  />
                  {student.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="tabular mt-1 font-mono text-xs text-[var(--ink-secondary)]">
                {student.student_id} · {student.records.length}/{MAX_HELD_BOOKS} held
              </p>

              {hasOverdue ? (
                <div
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-lg bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--status-danger-ink)]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Return overdue book before issuing another copy.
                </div>
              ) : null}

              {student.records.length > 0 ? (
                <ul className="mt-3 divide-y divide-[var(--seam-hairline)] border-t border-[var(--seam-hairline)] pt-2">
                  {student.records.map((rec) => (
                    <li
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--ink-primary)]">{rec.book.title}</p>
                        <p className="tabular font-mono text-[11px] text-[var(--ink-muted)]">
                          #{rec.id}
                          {rec.due_at ? ` · Due ${formatManilaDateTime(rec.due_at)}` : ""}
                          {rec.pickup_until
                            ? ` · Pick up by ${formatManilaDateTime(rec.pickup_until)}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={rec.status} />
                        {rec.is_overdue ? <OverdueBadge /> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-xs text-[var(--ink-muted)]">No active borrowings.</p>
              )}
            </div>

            {/* Step 2: Walk-In Book Picker & Submit */}
            {student.is_active ? (
              <div className="space-y-3.5">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Issue walk-in book
                </h3>

                <form onSubmit={handleBookSearch} className="flex gap-2">
                  <label htmlFor="walkin-book-query" className="visually-hidden">
                    Search book title or author for walk-in
                  </label>
                  <input
                    id="walkin-book-query"
                    type="search"
                    value={bookQuery}
                    onChange={(e) => setBookQuery(e.target.value)}
                    placeholder="Search title or author..."
                    className="field-input"
                  />
                  <button
                    type="submit"
                    disabled={searchingBooks}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-3.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)]"
                  >
                    {searchingBooks ? "..." : "Find"}
                  </button>
                </form>

                {bookMatches.length > 0 ? (
                  <ul className="max-h-48 divide-y divide-[var(--seam-hairline)] overflow-y-auto rounded-lg border border-[var(--seam-hairline)] bg-[var(--plate-elevated)]">
                    {bookMatches.map((book) => {
                      const isSelected = selectedBook?.id === book.id;
                      return (
                        <li key={book.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedBook(book)}
                            className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-xs transition-colors hover:bg-[var(--canvas-vellum)]"
                            style={{
                              backgroundColor: isSelected
                                ? "var(--status-available-bg)"
                                : undefined,
                            }}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[var(--ink-primary)]">
                                {book.title}
                              </p>
                              <p className="truncate text-[var(--ink-secondary)]">{book.author}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <AvailabilityBadge
                                available={book.copies_available}
                                total={book.copies_total}
                                compact
                              />
                              {isSelected ? (
                                <Check
                                  className="h-4 w-4 text-[var(--status-available-ink)]"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {selectedBook ? (
                  <form
                    onSubmit={handleRecordWalkIn}
                    noValidate
                    className="space-y-3 rounded-xl bg-[var(--canvas-vellum)] p-4"
                  >
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Selected:{" "}
                      <strong className="text-[var(--ink-primary)]">{selectedBook.title}</strong>{" "}
                      <span className="tabular font-mono">(#{selectedBook.id})</span>
                    </p>
                    <div>
                      <label
                        htmlFor="walkin-due-date"
                        className="block text-xs font-medium text-[var(--ink-primary)]"
                      >
                        Due date (optional — defaults to{" "}
                        {formatPlainCalendarDate(bounds.defaultDue)})
                      </label>
                      <input
                        id="walkin-due-date"
                        type="date"
                        min={bounds.min}
                        max={bounds.max}
                        value={dueDate}
                        onChange={(e) => {
                          setDueDate(e.target.value);
                          if (dueError) setDueError(null);
                        }}
                        className="field-input tabular mt-1 font-mono"
                      />
                      {dueError ? (
                        <p
                          role="alert"
                          className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
                        >
                          {dueError}
                        </p>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      Existing waiting requests for this title are handed over automatically.
                    </p>
                    <button
                      type="submit"
                      disabled={recordingWalkIn}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                    >
                      <BookPlus className="h-4 w-4" aria-hidden="true" />
                      {recordingWalkIn ? "Recording..." : "Record walk-in borrow"}
                    </button>
                  </form>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </ModalDialog>
  );
}
