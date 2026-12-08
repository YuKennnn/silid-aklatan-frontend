"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isApiError } from "@/lib/api/errors";

export type ToastTone = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
  retryAfterSeconds?: number | null;
}

interface ToastContextValue {
  notify: (tone: ToastTone, message: string, retryAfterSeconds?: number | null) => void;
  notifySuccess: (message: string) => void;
  notifyInfo: (message: string) => void;
  notifyError: (error: unknown, fallback?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) {
        clearTimeout(timer);
      }
      activeTimers.clear();
    };
  }, []);

  const notify = useCallback(
    (tone: ToastTone, message: string, retryAfterSeconds?: number | null) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-3), { id, tone, message, retryAfterSeconds }]);

      const durationMs =
        tone === "error"
          ? retryAfterSeconds
            ? Math.min(Math.max(retryAfterSeconds * 1000, 6000), 15000)
            : 7500
          : 4800;
      const timer = setTimeout(() => dismiss(id), durationMs);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  const notifySuccess = useCallback((message: string) => notify("success", message), [notify]);
  const notifyInfo = useCallback((message: string) => notify("info", message), [notify]);
  const notifyError = useCallback(
    (error: unknown, fallback = "Something went wrong. Please try again.") => {
      if (isApiError(error)) {
        const suffix =
          error.status === 429 && error.retryAfterSeconds
            ? ` Try again in ${error.retryAfterSeconds}s.`
            : "";
        notify("error", `${error.detail}${suffix}`, error.retryAfterSeconds);
        return;
      }
      if (error instanceof Error && error.message) {
        notify("error", error.message);
        return;
      }
      notify("error", fallback);
    },
    [notify],
  );

  return (
    <ToastContext.Provider value={{ notify, notifySuccess, notifyInfo, notifyError }}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-2.5"
      >
        {toasts.map((toast) => {
          const isError = toast.tone === "error";
          const isSuccess = toast.tone === "success";
          return (
            <div
              key={toast.id}
              role={isError ? "alert" : "status"}
              aria-live={isError ? "assertive" : "polite"}
              className="pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 text-sm"
              style={{
                backgroundColor: isError
                  ? "var(--status-danger-bg)"
                  : isSuccess
                    ? "var(--status-available-bg)"
                    : "var(--plate-elevated)",
                color: isError
                  ? "var(--status-danger-ink)"
                  : isSuccess
                    ? "var(--status-available-ink)"
                    : "var(--ink-primary)",
                boxShadow: "0 12px 32px -12px rgb(13 34 27 / 0.25)",
              }}
            >
              {isError ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : isSuccess ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <p className="min-w-0 flex-1 leading-snug font-medium">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="-m-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-current/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
