interface BrandMarkProps {
  className?: string;
}

/** Pure geometric three-volume shelf emblem representing Silid Aklatan. */
export function BrandMark({ className = "h-7 w-7" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="4" width="5" height="20" rx="1.2" fill="currentColor" opacity="0.95" />
      <rect x="10.2" y="6.5" width="5" height="17.5" rx="1.2" fill="currentColor" opacity="0.72" />
      <path
        d="M17.6 5.2L22.3 4.3C22.95 4.18 23.58 4.61 23.7 5.26L26.2 19.6L26.75 22.8C26.86 23.45 26.43 24.08 25.78 24.2L21.1 25.05C20.45 25.17 19.82 24.74 19.7 24.09L16.65 6.62C16.54 5.97 16.96 5.33 17.6 5.2Z"
        fill="#c84b38"
      />
    </svg>
  );
}
