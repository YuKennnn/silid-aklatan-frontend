"use client";

import {
  AlertCircle,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Compass,
  Send,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { BookCover } from "@/components/ui/BookCover";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AvailabilityBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastRegion";
import { homeRouteForProfile, useAuth } from "@/features/auth/AuthProvider";
import { getBook } from "@/lib/api/books";
import { requestBook } from "@/lib/api/borrowing";
import { getBookRecommendations } from "@/lib/api/chat";
import { isApiError } from "@/lib/api/errors";
import { CHAT_DAILY_LIMIT, MAX_HELD_BOOKS, MAX_TEXT_LENGTH } from "@/lib/constants";
import type { Book, ChatResponse } from "@/lib/types";
import { validateChatMessage } from "@/lib/validation";

const TOPIC_CHIPS: { label: string; prompt: string }[] = [
  { label: "Marine fisheries", prompt: "Aquaculture and marine fisheries management" },
  { label: "Algorithms & SQL", prompt: "Introductory programming, algorithms, and SQL" },
  { label: "Public administration", prompt: "Philippine public administration and governance" },
  { label: "Entrepreneurship", prompt: "Business planning and entrepreneurship basics" },
];

export function RecommenderView() {
  const router = useRouter();
  const { profile } = useAuth();
  const { notifySuccess, notifyError } = useToast();

  const [message, setMessage] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [response, setResponse] = useState<ChatResponse | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [serviceNotice, setServiceNotice] = useState<string | null>(null);
  const [borrowTarget, setBorrowTarget] = useState<Book | null>(null);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (profile && profile.role !== "student") {
      router.replace(homeRouteForProfile(profile));
    }
  }, [profile, router]);

  async function submitPrompt(rawText: string) {
    const validationError = validateChatMessage(rawText);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    setFieldError(null);
    setServiceNotice(null);
    setSubmitting(true);
    try {
      const data = await getBookRecommendations(rawText.trim());
      setResponse(data);
      setLastPrompt(rawText.trim());
    } catch (error) {
      if (isApiError(error)) {
        if (error.fieldErrors.message) {
          setFieldError(error.fieldErrors.message);
        } else if (error.status === 429 || error.status === 503) {
          const waitSuffix = error.retryAfterSeconds
            ? ` Try again in ${error.retryAfterSeconds}s.`
            : "";
          setServiceNotice(`${error.detail}${waitSuffix}`);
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    void submitPrompt(message);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !submitting) {
      event.preventDefault();
      void submitPrompt(message);
    }
  }

  async function syncBookAvailability(bookId: number) {
    try {
      const freshBook = await getBook(bookId);
      setResponse((prev) =>
        prev
          ? {
              ...prev,
              recommendations: prev.recommendations.map((rec) =>
                rec.book.id === bookId ? { ...rec, book: freshBook } : rec,
              ),
            }
          : prev,
      );
    } catch {
      // Keep existing card if follow-up refresh fails (e.g., book was retired).
    }
  }

  async function handleConfirmQuickRequest() {
    if (!borrowTarget) return;
    const bookId = borrowTarget.id;
    const title = borrowTarget.title;
    setRequesting(true);
    try {
      await requestBook(bookId);
      setBorrowTarget(null);
      notifySuccess(`Borrow request submitted for "${title}".`);
      await syncBookAvailability(bookId);
    } catch (error) {
      setBorrowTarget(null);
      notifyError(error);
      if (isApiError(error) && error.status === 409) {
        await syncBookAvailability(bookId);
      }
    } finally {
      setRequesting(false);
    }
  }

  if (!profile || profile.role !== "student") {
    return null;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-2 sm:pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
          Book Assistant
        </h1>
        <span className="tabular rounded-full bg-[var(--panel-stone)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)]">
          {response !== null
            ? `${response.remaining_today}/${CHAT_DAILY_LIMIT} left today`
            : `${CHAT_DAILY_LIMIT} / day`}
        </span>
      </div>

      {/* Unified Spotlight Composer */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="surface-card overflow-hidden transition-shadow focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/25"
      >
        <label htmlFor="assistant-prompt" className="visually-hidden">
          Describe a course topic or book you are looking for
        </label>
        <textarea
          id="assistant-prompt"
          name="message"
          rows={4}
          maxLength={MAX_TEXT_LENGTH}
          aria-invalid={fieldError ? "true" : undefined}
          aria-describedby={fieldError ? "assistant-error assistant-privacy" : "assistant-privacy"}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (fieldError && validateChatMessage(e.target.value) === null) {
              setFieldError(null);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Describe a course topic or research subject..."
          className="w-full resize-none bg-transparent px-5 pt-4 pb-3 text-base leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:text-[15px]"
        />

        {fieldError ? (
          <p
            id="assistant-error"
            role="alert"
            className="px-5 pb-2 text-xs font-medium text-[var(--status-danger-ink)]"
          >
            {fieldError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--seam-hairline)] bg-[var(--canvas-vellum)]/55 px-4 py-2.5">
          <p
            id="assistant-privacy"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]"
          >
            <ShieldAlert
              className="h-3.5 w-3.5 shrink-0 text-[var(--status-borrowed-ink)]"
              aria-hidden="true"
            />
            Do not enter personal details.
          </p>

          <div className="flex items-center gap-3">
            <span className="tabular font-mono text-xs text-[var(--ink-muted)]">
              {message.length}/{MAX_TEXT_LENGTH}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {submitting ? "Searching..." : "Find books"}
            </button>
          </div>
        </div>
      </form>

      {/* Short Topic Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {TOPIC_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={submitting}
            onClick={() => {
              setMessage(chip.prompt);
              setFieldError(null);
            }}
            className="rounded-full bg-[var(--panel-stone)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone-hover)] hover:text-[var(--ink-primary)] disabled:opacity-50"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Rate Limit / Unavailable Notice */}
      {serviceNotice ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--status-danger-bg)] px-4 py-3.5 text-sm text-[var(--status-danger-ink)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{serviceNotice}</p>
          </div>
          <Link
            href="/catalog"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--shell-forest)] px-3.5 text-xs font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Search catalog
          </Link>
        </div>
      ) : null}

      {/* Loading Indicator */}
      {submitting ? (
        <div className="surface-card flex items-center gap-3 p-5" aria-busy="true">
          <Compass className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <p className="text-sm text-[var(--ink-secondary)]">
            Matching titles from the catalog...
          </p>
        </div>
      ) : null}

      {/* Results Area */}
      {!submitting && response ? (
        <section aria-label="Recommendation results" className="space-y-4 pt-1">
          {lastPrompt ? (
            <p className="text-xs text-[var(--ink-muted)]">
              Matches for{" "}
              <span className="font-medium text-[var(--ink-primary)]">&ldquo;{lastPrompt}&rdquo;</span>
            </p>
          ) : null}

          {response.recommendations.length === 0 ? (
            <div className="surface-card p-6">
              <p className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                {response.message || "No matching book found."}
              </p>
              <Link
                href="/catalog"
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Search catalog
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {response.recommendations.map(({ book, reason }) => (
                <li key={book.id} className="surface-card p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <BookCover
                      bookId={book.id}
                      title={book.title}
                      author={book.author}
                      coverId={book.cover_id}
                      subject={book.subject}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[var(--ink-muted)]">{book.subject}</span>
                        <AvailabilityBadge
                          available={book.copies_available}
                          total={book.copies_total}
                          isRetired={book.is_retired}
                        />
                      </div>

                      <h2 className="mt-1 font-serif text-xl leading-snug font-semibold text-[var(--ink-primary)]">
                        <Link
                          href={`/catalog/${book.id}`}
                          className="transition-colors hover:text-[var(--accent-primary)]"
                        >
                          {book.title}
                        </Link>
                      </h2>
                      <p className="text-sm text-[var(--ink-secondary)]">{book.author}</p>

                      <div className="mt-3 rounded-lg bg-[var(--canvas-vellum)] px-3.5 py-2.5">
                        <p className="text-sm leading-relaxed text-[var(--ink-primary)]">{reason}</p>
                        <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                          AI-written note — verify details before borrowing.
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        {!profile.needs_student_id ? (
                          <button
                            type="button"
                            disabled={book.copies_available === 0}
                            onClick={() => setBorrowTarget(book)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
                          >
                            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                            {book.copies_available === 0 ? "Unavailable" : "Request to Borrow"}
                          </button>
                        ) : (
                          <Link
                            href="/onboarding/student-id"
                            className="inline-flex min-h-9 items-center rounded-lg bg-[var(--status-borrowed-bg)] px-3.5 text-xs font-semibold text-[var(--status-borrowed-ink)]"
                          >
                            Add Student ID to borrow
                          </Link>
                        )}
                        <Link
                          href={`/catalog/${book.id}`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--panel-stone)] hover:text-[var(--ink-primary)]"
                        >
                          View
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <ConfirmDialog
        open={borrowTarget !== null}
        title="Request to borrow this book?"
        description={`Uses 1 of your ${MAX_HELD_BOOKS} active borrow slots.`}
        confirmLabel="Confirm request"
        loadingLabel="Requesting..."
        cancelLabel="Cancel"
        variant="primary"
        isLoading={requesting}
        details={
          borrowTarget ? (
            <div className="rounded-lg bg-[var(--canvas-vellum)] p-3.5 text-sm">
              <p className="font-serif font-semibold text-[var(--ink-primary)]">
                {borrowTarget.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{borrowTarget.author}</p>
            </div>
          ) : null
        }
        onConfirm={() => void handleConfirmQuickRequest()}
        onClose={() => setBorrowTarget(null)}
      />
    </div>
  );
}
