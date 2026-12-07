"use client";

import { useState } from "react";
import { openLibraryCoverUrl } from "@/lib/constants";

interface BookCoverProps {
  bookId: number;
  title: string;
  author: string;
  coverId: number | null;
  subject?: string;
  size?: "sm" | "md" | "lg" | "fluid";
  className?: string;
}

const CLOTH_BINDINGS = [
  { bg: "#17372c", spine: "#0e241c", foil: "#e5d9bd" },
  { bg: "#6c2c22", spine: "#4b1d16", foil: "#f0e1cf" },
  { bg: "#213a4e", spine: "#152736", foil: "#dce5ec" },
  { bg: "#4e3f27", spine: "#362b1a", foil: "#ece0c9" },
  { bg: "#2c3d37", spine: "#1d2a25", foil: "#e1e7e2" },
  { bg: "#3d2f45", spine: "#291e30", foil: "#e8dfed" },
];

const SIZE_CLASSES: Record<NonNullable<BookCoverProps["size"]>, string> = {
  sm: "w-11 h-16 rounded-[4px]",
  md: "w-full aspect-[2/3] max-w-[11rem] rounded-[6px]",
  lg: "w-full aspect-[2/3] max-w-[16rem] rounded-[8px]",
  fluid: "w-full aspect-[2/3] rounded-[6px]",
};

/**
 * Loads Open Library covers directly with ?default=false (never bulk-proxied).
 * Falls back to a clean cloth-bound typographic cover plate when unavailable.
 */
export function BookCover({
  bookId,
  title,
  author,
  coverId,
  subject,
  size = "md",
  className = "",
}: BookCoverProps) {
  const [failedCoverId, setFailedCoverId] = useState<number | null>(null);
  const showImage = coverId !== null && failedCoverId !== coverId;
  const binding = CLOTH_BINDINGS[Math.abs(bookId) % CLOTH_BINDINGS.length];

  if (showImage) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} ${className} relative shrink-0 overflow-hidden bg-[var(--panel-stone)]`}
      >
        <img
          src={openLibraryCoverUrl(coverId)}
          alt={`Cover of ${title}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedCoverId(coverId)}
          className="h-full w-full object-cover"
        />
        {/* Subtle book spine crease highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5"
          style={{
            background:
              "linear-gradient(90deg, rgb(0 0 0 / 0.18) 0%, rgb(255 255 255 / 0.14) 55%, transparent 100%)",
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} ${className} relative flex shrink-0 flex-col justify-between overflow-hidden select-none`}
      style={{ backgroundColor: binding.bg, color: binding.foil }}
    >
      {/* Bound spine */}
      <div
        className="absolute inset-y-0 left-0 w-[10%]"
        style={{
          backgroundColor: binding.spine,
          boxShadow: "inset -1px 0 0 rgb(255 255 255 / 0.14)",
        }}
      />
      {/* Top light sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(155deg, rgb(255 255 255 / 0.08) 0%, transparent 45%, rgb(0 0 0 / 0.16) 100%)",
        }}
      />

      {size === "sm" ? (
        <div className="relative flex h-full items-center justify-center pl-1">
          <span className="font-serif text-sm font-semibold tracking-tight opacity-95">
            {title.slice(0, 2).toUpperCase()}
          </span>
        </div>
      ) : (
        <div className="relative flex h-full flex-col justify-between py-4 pr-3.5 pl-[16%]">
          <div className="h-[1.5px] w-7 opacity-45" style={{ backgroundColor: binding.foil }} />

          <div className="my-auto py-2">
            <p
              className={`font-serif leading-[1.2] font-semibold tracking-[-0.015em] ${
                size === "lg" ? "line-clamp-5 text-xl" : "line-clamp-4 text-[0.95rem]"
              }`}
              style={{ color: "#fbf9f4" }}
            >
              {title}
            </p>
            <p
              className={`mt-2 line-clamp-2 leading-snug opacity-80 ${
                size === "lg" ? "text-xs" : "text-[0.72rem]"
              }`}
            >
              {author}
            </p>
          </div>

          <p className="truncate text-[0.65rem] font-medium tracking-wide opacity-65">
            {subject || "DNSC Collection"}
          </p>
        </div>
      )}
    </div>
  );
}
