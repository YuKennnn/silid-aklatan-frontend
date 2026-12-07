import Link from "next/link";
import { BookCover } from "@/components/ui/BookCover";
import { AvailabilityBadge } from "@/components/ui/StatusBadge";
import type { Book } from "@/lib/types";

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  return (
    <article>
      <Link
        href={`/catalog/${book.id}`}
        className="group block rounded-lg focus-visible:outline-offset-4"
      >
        <div className="relative">
          <BookCover
            bookId={book.id}
            title={book.title}
            author={book.author}
            coverId={book.cover_id}
            subject={book.subject}
            size="fluid"
            className="book-shelf-cover"
          />
          <div className="pointer-events-none absolute top-2 right-2 drop-shadow-sm">
            <AvailabilityBadge
              available={book.copies_available}
              total={book.copies_total}
              isRetired={book.is_retired}
              compact
            />
          </div>
        </div>

        <h2 className="mt-3 line-clamp-2 font-serif text-[0.98rem] leading-[1.28] font-semibold tracking-[-0.01em] text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
          {book.title}
        </h2>
        <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">{book.author}</p>
        <p className="mt-0.5 truncate text-[11px] text-[var(--ink-muted)]">{book.subject}</p>
      </Link>
    </article>
  );
}
