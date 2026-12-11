"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ColdStartBanner } from "@/components/layout/ColdStartBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { isApiError } from "@/lib/api/errors";
import { saveStudentId } from "@/lib/api/me";
import { normalizeStudentId, validateStudentId } from "@/lib/validation";
import { useAuth } from "./AuthProvider";

export function StudentIdForm() {
  const router = useRouter();
  const { profile, setProfile, signOut } = useAuth();
  const { notifySuccess, notifyError } = useToast();

  const [studentId, setStudentId] = useState("");
  const [touched, setTouched] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalized = normalizeStudentId(studentId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    const error = validateStudentId(studentId);
    if (error) {
      setFieldError(error);
      inputRef.current?.focus();
      return;
    }
    setFieldError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmedSave() {
    setSubmitting(true);
    try {
      const updated = await saveStudentId(normalized);
      setProfile(updated);
      setConfirmOpen(false);
      notifySuccess("Student ID saved. You can now borrow books.");
      router.replace("/catalog");
    } catch (error) {
      setConfirmOpen(false);
      if (isApiError(error)) {
        if (error.fieldErrors.student_id) {
          setFieldError(error.fieldErrors.student_id);
        } else if (error.status === 409) {
          setFieldError(error.detail);
        }
        notifyError(error);
      } else {
        notifyError(error);
      }
      inputRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)]">
      <ColdStartBanner />
      <header className="forest-canvas px-5 py-3.5 text-[var(--shell-ink)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark className="h-6 w-6 shrink-0 text-[var(--shell-ink)]" />
            <span className="font-serif text-lg leading-none font-semibold tracking-tight whitespace-nowrap">
              Silid Aklatan
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSignOutConfirmOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[var(--shell-muted)] transition-colors hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="surface-card p-7 sm:p-9">
          <h1 className="font-serif text-2xl leading-tight font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[1.75rem]">
            Enter your Student ID
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            {profile?.name ? (
              <>
                <span className="font-medium text-[var(--ink-primary)] capitalize">
                  {profile.name}
                </span>
                {" · "}
              </>
            ) : null}
            <span>{profile?.email}</span>
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="student-id-input"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Student ID
              </label>
              <input
                ref={inputRef}
                id="student-id-input"
                name="student_id"
                type="text"
                required
                minLength={4}
                maxLength={20}
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                aria-invalid={fieldError ? "true" : undefined}
                aria-describedby={
                  fieldError ? "student-id-hint student-id-error" : "student-id-hint"
                }
                value={studentId}
                onChange={(e) => {
                  const next = e.target.value;
                  setStudentId(next);
                  if (fieldError && validateStudentId(next) === null) {
                    setFieldError(null);
                  }
                }}
                onBlur={() => {
                  if (touched || studentId.trim().length > 0) {
                    setTouched(true);
                    setFieldError(validateStudentId(studentId));
                  }
                }}
                placeholder="2023-00123"
                className="field-input tabular mt-1.5 font-mono"
              />
              <p id="student-id-hint" className="mt-2 text-xs text-[var(--ink-muted)]">
                Enter the number printed on your DNSC ID card (4–20 digits and dashes). Saved once
                permanently.
              </p>
              {fieldError ? (
                <p
                  id="student-id-error"
                  role="alert"
                  className="mt-1.5 text-sm font-medium text-[var(--status-danger-ink)]"
                >
                  {fieldError}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => router.push("/catalog")}
                className="text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                Skip for now
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)] disabled:opacity-60"
              >
                Save Student ID
              </button>
            </div>
          </form>
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title="Save this Student ID?"
        description="Once saved, it is permanently linked to your account. Contact a librarian or administrator if a correction is ever needed."
        confirmLabel="Save permanently"
        loadingLabel="Saving..."
        cancelLabel="Edit"
        variant="danger"
        isLoading={submitting}
        details={
          <div className="rounded-lg bg-[var(--canvas-vellum)] px-4 py-3 text-center">
            <p className="tabular font-mono text-xl font-semibold text-[var(--ink-primary)]">
              {normalized}
            </p>
          </div>
        }
        onConfirm={() => void handleConfirmedSave()}
        onClose={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={signOutConfirmOpen}
        title="Sign out of Silid Aklatan?"
        description="Your Student ID has not been saved yet. You can enter it next time you sign in."
        confirmLabel="Sign out"
        loadingLabel="Signing out..."
        cancelLabel="Stay signed in"
        variant="danger"
        isLoading={signingOut}
        onConfirm={async () => {
          setSigningOut(true);
          try {
            await signOut();
            setSignOutConfirmOpen(false);
          } finally {
            setSigningOut(false);
          }
        }}
        onClose={() => setSignOutConfirmOpen(false)}
      />
    </div>
  );
}
