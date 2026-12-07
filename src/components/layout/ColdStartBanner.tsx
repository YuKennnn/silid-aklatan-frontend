"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { subscribeSlowRequests } from "@/lib/api/client";

/**
 * Surfaces a calm notice when the Render free-tier backend is waking from idle (>4s).
 */
export function ColdStartBanner() {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    return subscribeSlowRequests(setIsSlow);
  }, []);

  if (!isSlow) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-[var(--status-borrowed-bg)] px-4 py-2 text-xs font-medium text-[var(--status-borrowed-ink)]"
    >
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <p>Waking up the library server — first load can take up to a minute.</p>
    </div>
  );
}
