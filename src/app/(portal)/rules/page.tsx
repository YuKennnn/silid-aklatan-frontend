import { ExternalLink } from "lucide-react";
import {
  ALLOWED_EMAIL_DOMAIN,
  CHAT_DAILY_LIMIT,
  CHAT_PER_MINUTE_LIMIT,
  COPIES_PER_BOOK,
  DEFAULT_BORROW_DAYS,
  MAX_DUE_DAYS,
  MAX_HELD_BOOKS,
  OPEN_LIBRARY_BASE_URL,
  PICKUP_WINDOW_DAYS,
} from "@/lib/constants";

export default function LibraryRulesPage() {
  return (
    <article className="mx-auto max-w-[68ch] space-y-6">
      <header className="space-y-2">
        <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
          Library Rules
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Borrowing limits, deadlines, and privacy rules enforced by the DNSC Learning Resource
          Center.
        </p>
      </header>

      <section aria-labelledby="limits-heading" className="surface-card p-6">
        <h2
          id="limits-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Borrowing limits &amp; deadlines
        </h2>
        <dl className="mt-4 divide-y divide-[var(--seam-hairline)] text-sm">
          <div className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Active book limit</dt>
            <dd className="text-[var(--ink-primary)]">
              Up to <strong className="tabular">{MAX_HELD_BOOKS}</strong> books at once across{" "}
              <span className="font-medium">Requested</span>,{" "}
              <span className="font-medium">Ready for pickup</span>, and{" "}
              <span className="font-medium">Borrowed</span> records, with at most 1 copy per title.
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Catalog copies</dt>
            <dd className="text-[var(--ink-primary)]">
              Each catalog title holds <strong className="tabular">{COPIES_PER_BOOK}</strong> copies.
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Standard borrow period</dt>
            <dd className="text-[var(--ink-primary)]">
              <strong className="tabular">{DEFAULT_BORROW_DAYS} days</strong> by default. Staff may
              set a due date from today up to <strong className="tabular">{MAX_DUE_DAYS} days</strong>{" "}
              ahead at handover.
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Pickup window</dt>
            <dd className="text-[var(--ink-primary)]">
              Books marked <span className="font-medium">Ready for pickup</span> stay reserved until
              the end of the <strong className="tabular">{PICKUP_WINDOW_DAYS}nd</strong> calendar
              day, then expire automatically so the copy returns to the shelf.
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Overdue policy</dt>
            <dd className="text-[var(--ink-primary)]">
              There are no renewals and no fines, but any overdue book blocks new requests,
              handovers, and walk-in borrows until returned at the desk.
            </dd>
          </div>
          <div className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[var(--ink-muted)]">Time zone</dt>
            <dd className="text-[var(--ink-primary)]">
              All pickup deadlines, due dates, and daily limits follow Philippine Time (
              <span className="font-mono text-xs">Asia/Manila, UTC+8</span>).
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="workflow-heading" className="surface-card space-y-3 p-6 text-sm">
        <h2
          id="workflow-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Accounts &amp; borrowing flow
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-[var(--ink-secondary)]">
          <li>
            Only active <span className="font-mono text-xs">@{ALLOWED_EMAIL_DOMAIN}</span> Google
            accounts may sign in.
          </li>
          <li>
            Students may browse the catalog right away, but must save their Student ID once
            permanently before requesting books. Contact a librarian or administrator if a saved
            Student ID needs correction.
          </li>
          <li>
            Waiting requests (<span className="font-medium text-[var(--ink-primary)]">Requested</span>{" "}
            or <span className="font-medium text-[var(--ink-primary)]">Ready for pickup</span>) can
            be cancelled anytime in{" "}
            <span className="font-medium text-[var(--ink-primary)]">My Borrowings</span>.
          </li>
          <li>
            Retiring a title hides it from students and automatically rejects waiting requests with
            the reason <span className="font-medium text-[var(--ink-primary)]">Book retired</span>.
            Copies already borrowed remain due until returned.
          </li>
        </ul>
      </section>

      <section aria-labelledby="assistant-rules-heading" className="surface-card space-y-3 p-6 text-sm">
        <h2
          id="assistant-rules-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Book Assistant &amp; privacy
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-[var(--ink-secondary)]">
          <li>
            Students receive up to <strong className="tabular">{CHAT_DAILY_LIMIT}</strong>{" "}
            recommendations per day (resetting at midnight PH time) and{" "}
            <strong className="tabular">{CHAT_PER_MINUTE_LIMIT}</strong> messages per minute, within
            a shared daily school limit of <strong className="tabular">50</strong> AI calls.
          </li>
          <li>
            Do not type personal details, Student IDs, or email addresses into the Book Assistant.
            Messages are not saved, and AI descriptions are unverified — check book details in the
            catalog before borrowing.
          </li>
          <li>
            Catalog book covers and bibliographic links are credited to{" "}
            <a
              href={OPEN_LIBRARY_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)] underline"
            >
              Open Library
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </li>
        </ul>
      </section>
    </article>
  );
}
