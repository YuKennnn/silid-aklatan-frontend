"use client";

import {
  AlertCircle,
  BookPlus,
  Check,
  ClipboardList,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AvailabilityBadge, OverdueBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { homeRouteForProfile, useAuth } from "@/features/auth/AuthProvider";
import { searchBooks } from "@/lib/api/books";
import { isApiError } from "@/lib/api/errors";
import { createWalkInBorrow, findStudentById } from "@/lib/api/staff";
import { MAX_HELD_BOOKS, MAX_TEXT_LENGTH } from "@/lib/constants";
import {
  addCalendarDays,
  formatManilaDateTime,
  formatPlainCalendarDate,
  getDueDateBounds,
} from "@/lib/date";
import type { Book, StudentFound } from "@/lib/types";
import { normalizeStudentId, validateDueDate, validateStudentId } from "@/lib/validation";

/**
 * Full-page Staff Walk-In & Student Lookup workspace.
 * Uses POST /students/find so student_id never appears in browser URLs, query params, or storage.
 * State stays in memory only and resets cleanly on unmount or via Clear / Next student.
 */
export function WalkInWorkspace() {
  const router = useRouter();
  const { profile } = useAuth();
  const { notifySuccess, notifyInfo, notifyError } = useToast();
  const bounds = getDueDateBounds();
  const isLibrarian = profile?.role === "librarian";

  useEffect(() => {
    if (profile && !isLibrarian) {
      router.replace(homeRouteForProfile(profile));
    }
  }, [profile, isLibrarian, router]);

  const [studentIdInput, setStudentIdInput] = useState("");
  const [studentError, setStudentError] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const [student, setStudent] = useState<StudentFound | null>(null);

  const [bookQuery, setBookQuery] = useState("");
  const [searchingBooks, setSearchingBooks] = useState(false);
  const [hasSearchedBooks, setHasSearchedBooks] = useState(false);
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

  function handleClearSession() {
    setStudentIdInput("");
    setStudentError(null);
    setStudent(null);
    setBookQuery("");
    setBookMatches([]);
    setHasSearchedBooks(false);
    setSelectedBook(null);
    setDueDate("");
    setDueError(null);
  }

  async function handleBookSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchingBooks(true);
    try {
      const page = await searchBooks({
        q: bookQuery,
        available_only: false,
        page: 1,
        page_size: 10,
      });
      setBookMatches(page.items.filter((b) => !b.is_retired));
      setHasSearchedBooks(true);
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
      await lookupStudent(student.student_id);
    } catch (error) {
      notifyError(error);
      if (isApiError(error) && error.status === 409) {
        await lookupStudent(student.student_id);
      }
    } finally {
      setRecordingWalkIn(false);
    }
  }

  const hasOverdue = student?.records.some((r) => r.is_overdue) ?? false;
  const atLimit = (student?.records.length ?? 0) >= MAX_HELD_BOOKS;

  if (!profile || !isLibrarian) {
    return null;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
          Walk-In &amp; Lookup
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {student ? (
            <button
              type="button"
              onClick={handleClearSession}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-3.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear / Next student
            </button>
          ) : null}
          <Link
            href="/staff/desk"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--panel-stone)] px-3.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone-hover)]"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Circulation Desk
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        {/* Column 1: Student Lookup & Current Holdings */}
        <section aria-labelledby="student-lookup-heading" className="surface-card space-y-5 p-6">
          <div>
            <h2
              id="student-lookup-heading"
              className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
            >
              Find student
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Enter an exact Student ID to view active holdings before issuing a book.
            </p>
          </div>

          <form onSubmit={handleFindSubmit} noValidate className="space-y-2">
            <label
              htmlFor="walkin-student-id"
              className="block text-sm font-medium text-[var(--ink-primary)]"
            >
              Student ID
            </label>
            <div className="flex gap-2">
              <input
                id="walkin-student-id"
                name="student_id"
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={20}
                aria-invalid={studentError ? "true" : undefined}
                aria-describedby={studentError ? "walkin-student-error" : undefined}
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
              <p
                id="walkin-student-error"
                role="alert"
                className="text-xs font-medium text-[var(--status-danger-ink)]"
              >
                {studentError}
              </p>
            ) : null}
          </form>

          {student ? (
            <div className="space-y-4 border-t border-[var(--seam-hairline)] pt-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
                  <div>
                    <h3 className="font-serif text-lg leading-tight font-semibold text-[var(--ink-primary)] capitalize">
                      {student.name || "Unnamed student"}
                    </h3>
                    <p className="tabular mt-0.5 font-mono text-xs text-[var(--ink-secondary)]">
                      {student.student_id} · {student.records.length}/{MAX_HELD_BOOKS} held
                    </p>
                  </div>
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

              {!student.is_active ? (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-ink)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  This account is inactive and cannot borrow books.
                </div>
              ) : null}

              {hasOverdue ? (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-ink)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Student has an overdue book. Record its return on the Circulation Desk first.
                </div>
              ) : atLimit ? (
                <div className="rounded-lg bg-[var(--status-borrowed-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-borrowed-ink)]">
                  Student already holds {MAX_HELD_BOOKS} of {MAX_HELD_BOOKS} allowed books.
                  Existing waiting requests for a title can still be handed over.
                </div>
              ) : null}

              {student.records.length > 0 ? (
                <ul className="divide-y divide-[var(--seam-hairline)] border-t border-[var(--seam-hairline)] pt-2">
                  {student.records.map((rec) => (
                    <li
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--ink-primary)]">{rec.book.title}</p>
                        <p className="tabular mt-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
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
                <p className="text-xs text-[var(--ink-muted)]">
                  No active borrowings on this account.
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-[var(--canvas-vellum)] px-4 py-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Student IDs are sent privately in the request body and never stored in browser history.
              Clear the screen between students on shared desk computers.
            </div>
          )}
        </section>

        {/* Column 2: Issue Walk-In Book */}
        <section aria-labelledby="walkin-issue-heading" className="surface-card space-y-5 p-6">
          <div>
            <h2
              id="walkin-issue-heading"
              className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
            >
              Issue walk-in book
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              If the student already has a waiting request for the selected book, it is handed over
              automatically.
            </p>
          </div>

          {!student ? (
            <div className="rounded-xl bg-[var(--canvas-vellum)] px-4 py-8 text-center text-sm text-[var(--ink-secondary)]">
              Look up a student by Student ID first to issue a walk-in borrow.
            </div>
          ) : !student.is_active ? (
            <div className="rounded-xl bg-[var(--status-danger-bg)] px-4 py-4 text-sm text-[var(--status-danger-ink)]">
              Walk-in borrowing is disabled for inactive accounts.
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleBookSearch} className="flex gap-2">
                <label htmlFor="walkin-book-query" className="visually-hidden">
                  Search book title or author for walk-in
                </label>
                <input
                  id="walkin-book-query"
                  type="search"
                  maxLength={MAX_TEXT_LENGTH}
                  value={bookQuery}
                  onChange={(e) => setBookQuery(e.target.value)}
                  placeholder="Search active title or author..."
                  className="field-input"
                />
                <button
                  type="submit"
                  disabled={searchingBooks}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)] disabled:opacity-60"
                >
                  {searchingBooks ? "Searching..." : "Find book"}
                </button>
              </form>

              {bookMatches.length > 0 ? (
                <ul className="max-h-60 divide-y divide-[var(--seam-hairline)] overflow-y-auto rounded-lg border border-[var(--seam-hairline)] bg-[var(--plate-elevated)]">
                  {bookMatches.map((book) => {
                    const isSelected = selectedBook?.id === book.id;
                    return (
                      <li key={book.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedBook(book)}
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-[var(--canvas-vellum)]"
                          style={{
                            backgroundColor: isSelected ? "var(--status-available-bg)" : undefined,
                          }}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--ink-primary)]">
                              {book.title}
                            </p>
                            <p className="truncate text-[var(--ink-secondary)]">
                              {book.author} · {book.subject}
                            </p>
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
              ) : hasSearchedBooks ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  No active catalog books matched that search phrase.
                </p>
              ) : null}

              {selectedBook ? (
                <form
                  onSubmit={handleRecordWalkIn}
                  noValidate
                  className="space-y-4 rounded-xl bg-[var(--canvas-vellum)] p-4"
                >
                  <div>
                    <p className="text-xs text-[var(--ink-muted)]">Selected title</p>
                    <p className="mt-0.5 font-serif text-base font-semibold text-[var(--ink-primary)]">
                      {selectedBook.title}{" "}
                      <span className="tabular font-mono text-xs font-normal text-[var(--ink-muted)]">
                        #{selectedBook.id}
                      </span>
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="walkin-due-date"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Due date{" "}
                      <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
                    </label>
                    <input
                      id="walkin-due-date"
                      type="date"
                      min={bounds.min}
                      max={bounds.max}
                      aria-invalid={dueError ? "true" : undefined}
                      aria-describedby={
                        dueError ? "walkin-due-hint walkin-due-error" : "walkin-due-hint"
                      }
                      value={dueDate}
                      onChange={(e) => {
                        setDueDate(e.target.value);
                        if (dueError) setDueError(null);
                      }}
                      className="field-input tabular mt-1.5 font-mono"
                    />
                    <p id="walkin-due-hint" className="mt-1.5 text-xs text-[var(--ink-muted)]">
                      Blank defaults to{" "}
                      <span className="font-medium text-[var(--ink-primary)]">
                        {formatPlainCalendarDate(bounds.defaultDue)}
                      </span>{" "}
                      (7 days, 11:59 PM PH).
                    </p>
                    {dueError ? (
                      <p
                        id="walkin-due-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[var(--status-danger-ink)]"
                      >
                        {dueError}
                      </p>
                    ) : null}

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDueDate("");
                          setDueError(null);
                        }}
                        className="rounded-full bg-[var(--panel-stone)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
                      >
                        Default (7d)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDueDate(addCalendarDays(bounds.min, 3));
                          setDueError(null);
                        }}
                        className="rounded-full bg-[var(--panel-stone)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
                      >
                        3 days
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDueDate(addCalendarDays(bounds.min, 14));
                          setDueError(null);
                        }}
                        className="rounded-full bg-[var(--panel-stone)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)]"
                      >
                        14 days
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={recordingWalkIn}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)] disabled:opacity-60"
                  >
                    <BookPlus className="h-4 w-4" aria-hidden="true" />
                    {recordingWalkIn ? "Recording..." : "Record walk-in borrow"}
                  </button>
                </form>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
