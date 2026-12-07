import type { BorrowStatus } from "@/lib/constants";

interface BadgeStyle {
  bg: string;
  ink: string;
  dot: string;
}

const STATUS_STYLES: Record<BorrowStatus, BadgeStyle> = {
  Requested: {
    bg: "var(--status-requested-bg)",
    ink: "var(--status-requested-ink)",
    dot: "var(--status-requested-dot)",
  },
  "Ready for pickup": {
    bg: "var(--status-available-bg)",
    ink: "var(--status-available-ink)",
    dot: "var(--status-available-dot)",
  },
  Borrowed: {
    bg: "var(--status-borrowed-bg)",
    ink: "var(--status-borrowed-ink)",
    dot: "var(--status-borrowed-dot)",
  },
  Returned: {
    bg: "var(--status-neutral-bg)",
    ink: "var(--status-neutral-ink)",
    dot: "var(--status-neutral-dot)",
  },
  Cancelled: {
    bg: "var(--status-neutral-bg)",
    ink: "var(--status-neutral-ink)",
    dot: "var(--status-neutral-dot)",
  },
  Rejected: {
    bg: "var(--status-danger-bg)",
    ink: "var(--status-danger-ink)",
    dot: "var(--status-danger-dot)",
  },
  Expired: {
    bg: "var(--status-neutral-bg)",
    ink: "var(--status-neutral-ink)",
    dot: "var(--status-neutral-dot)",
  },
  Voided: {
    bg: "var(--status-neutral-bg)",
    ink: "var(--status-neutral-ink)",
    dot: "var(--status-neutral-dot)",
  },
};

export function StatusBadge({ status }: { status: BorrowStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{
        backgroundColor: style.bg,
        color: style.ink,
      }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot }}
      />
      {status}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{
        backgroundColor: "var(--status-danger-bg)",
        color: "var(--status-danger-ink)",
      }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: "var(--status-danger-dot)" }}
      />
      Overdue
    </span>
  );
}

export function RetiredBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{
        backgroundColor: "var(--status-neutral-bg)",
        color: "var(--status-neutral-ink)",
      }}
    >
      Retired
    </span>
  );
}

export function AvailabilityBadge({
  available,
  total,
  isRetired = false,
  compact = false,
}: {
  available: number;
  total: number;
  isRetired?: boolean;
  compact?: boolean;
}) {
  if (isRetired) {
    return <RetiredBadge />;
  }
  const hasCopies = available > 0;
  return (
    <span
      className="tabular inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{
        backgroundColor: hasCopies ? "var(--status-available-bg)" : "var(--status-danger-bg)",
        color: hasCopies ? "var(--status-available-ink)" : "var(--status-danger-ink)",
      }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{
          backgroundColor: hasCopies
            ? "var(--status-available-dot)"
            : "var(--status-danger-dot)",
        }}
      />
      {compact
        ? `${available}/${total}`
        : hasCopies
          ? `${available} of ${total} available`
          : "All copies held"}
    </span>
  );
}
