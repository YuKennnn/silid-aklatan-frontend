import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="surface-card px-6 py-14 text-center">
      <h2 className="font-serif text-xl font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
        {title}
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-[var(--ink-secondary)]">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
