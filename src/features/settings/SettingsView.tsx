"use client";

import {
  ArrowRight,
  Contrast,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
} from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastRegion";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  getPreferencesSnapshot,
  getServerPreferencesSnapshot,
  isDefaultPreferences,
  resetPreferences,
  savePreferences,
  subscribePreferences,
  type ColorSchemePreference,
  type ContrastPreference,
  type DisplayPreferences,
  type MotionPreference,
  type TextSizePreference,
} from "@/lib/preferences";

function subscribeSystemDark(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemDarkSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getServerSystemDarkSnapshot(): boolean {
  return false;
}

interface RadioOption<T extends string> {
  value: T;
  label: string;
  description: string;
  icon?: typeof Sun;
}

function OptionGroup<T extends string>({
  legend,
  name,
  value,
  options,
  columns = 2,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: RadioOption<T>[];
  columns?: 2 | 3;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-[var(--ink-primary)]">{legend}</legend>
      <div
        className={`grid gap-2.5 ${columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
      >
        {options.map((option) => {
          const checked = value === option.value;
          const Icon = option.icon;
          return (
            <label
              key={option.value}
              className={`relative flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus-ring)] ${
                checked
                  ? "border-[var(--shell-forest)] bg-[var(--status-available-bg)]/55 text-[var(--ink-primary)]"
                  : "border-[var(--seam-hairline)] bg-[var(--canvas-vellum)]/65 text-[var(--ink-secondary)] hover:border-[var(--seam-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="visually-hidden"
              />
              {Icon ? (
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    checked ? "text-[var(--status-available-ink)]" : "text-[var(--ink-muted)]"
                  }`}
                  aria-hidden="true"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--ink-primary)]">
                    {option.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 rounded-full border-2 transition-colors ${
                      checked
                        ? "border-[var(--status-available-ink)] bg-[var(--status-available-ink)] shadow-[inset_0_0_0_2.5px_var(--plate-elevated)]"
                        : "border-[var(--seam-strong)]"
                    }`}
                  />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {option.description}
                </p>
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function SettingsView() {
  const { profile } = useAuth();
  const { notifyInfo } = useToast();
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const prefs = useSyncExternalStore(
    subscribePreferences,
    getPreferencesSnapshot,
    getServerPreferencesSnapshot,
  );
  const systemIsDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    getServerSystemDarkSnapshot,
  );

  const isStaff = profile?.role === "librarian" || profile?.role === "admin";
  const accountTitle = isStaff ? "Account & System" : "Account & Session";
  const atDefaults = isDefaultPreferences(prefs);

  function updatePrefs(patch: Partial<DisplayPreferences>) {
    savePreferences({ ...prefs, ...patch });
  }

  function handleConfirmReset() {
    resetPreferences();
    setResetConfirmOpen(false);
    notifyInfo("Display and accessibility settings reset to defaults.");
  }

  const themeOptions: RadioOption<ColorSchemePreference>[] = [
    {
      value: "light",
      label: "Light",
      description: "Warm paper daylight canvas (default).",
      icon: Sun,
    },
    {
      value: "dark",
      label: "Dark",
      description: "Low-glare archival pine-charcoal surfaces.",
      icon: Moon,
    },
    {
      value: "system",
      label: "System",
      description: `Follows device setting (currently ${systemIsDark ? "dark" : "light"}).`,
      icon: Monitor,
    },
  ];

  const textSizeOptions: RadioOption<TextSizePreference>[] = [
    {
      value: "standard",
      label: "Standard (100%)",
      description: "Default reading density across tables and book shelves.",
      icon: Type,
    },
    {
      value: "large",
      label: "Large (112%)",
      description: "Increases base text and spacing across every screen.",
      icon: Type,
    },
  ];

  const motionOptions: RadioOption<MotionPreference>[] = [
    {
      value: "system",
      label: "Follow system",
      description: "Uses subtle hover lifts and dialog transitions unless your OS reduces motion.",
      icon: Sparkles,
    },
    {
      value: "reduce",
      label: "Reduce motion",
      description: "Turns off card lifts, dialog slides, and loading pulses immediately.",
      icon: Sparkles,
    },
  ];

  const contrastOptions: RadioOption<ContrastPreference>[] = [
    {
      value: "standard",
      label: "Standard",
      description: "Soft archival dividers and muted secondary text.",
      icon: Contrast,
    },
    {
      value: "high",
      label: "High contrast",
      description: "Sharpens card borders, input outlines, and secondary text.",
      icon: Contrast,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl leading-none font-semibold tracking-tight text-[var(--ink-primary)]">
            Settings
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Display and accessibility preferences are saved on this browser only.
          </p>
        </div>

        <button
          type="button"
          disabled={atDefaults}
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--seam-strong)] bg-[var(--plate-elevated)] px-3.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--panel-stone)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset to defaults
        </button>
      </div>

      {/* Appearance */}
      <section aria-labelledby="appearance-heading" className="surface-card space-y-5 p-6">
        <div className="border-b border-[var(--seam-hairline)] pb-4">
          <h2
            id="appearance-heading"
            className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
          >
            Appearance
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Changes the page palette and native browser controls such as date pickers and
            scrollbars.
          </p>
        </div>

        <OptionGroup
          legend="Color theme"
          name="color-scheme"
          value={prefs.colorScheme}
          options={themeOptions}
          columns={3}
          onChange={(colorScheme) => updatePrefs({ colorScheme })}
        />
      </section>

      {/* Accessibility */}
      <section aria-labelledby="accessibility-heading" className="surface-card space-y-6 p-6">
        <div className="border-b border-[var(--seam-hairline)] pb-4">
          <h2
            id="accessibility-heading"
            className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
          >
            Accessibility
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Adjust readability, motion, and border contrast for your screen or shared campus desk.
          </p>
        </div>

        <OptionGroup
          legend="Text size"
          name="text-size"
          value={prefs.textSize}
          options={textSizeOptions}
          onChange={(textSize) => updatePrefs({ textSize })}
        />

        <div className="border-t border-[var(--seam-hairline)] pt-5">
          <OptionGroup
            legend="Animations & motion"
            name="motion-preference"
            value={prefs.motion}
            options={motionOptions}
            onChange={(motion) => updatePrefs({ motion })}
          />
        </div>

        <div className="border-t border-[var(--seam-hairline)] pt-5">
          <OptionGroup
            legend="Border & text contrast"
            name="contrast-preference"
            value={prefs.contrast}
            options={contrastOptions}
            onChange={(contrast) => updatePrefs({ contrast })}
          />
        </div>
      </section>

      {/* Account shortcut */}
      <section aria-labelledby="account-shortcut-heading" className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--panel-stone)] text-[var(--ink-primary)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="account-shortcut-heading"
                className="text-sm font-semibold text-[var(--ink-primary)]"
              >
                {accountTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                View your DNSC profile, Student ID status, active session, sign-out controls, and
                server status.
              </p>
            </div>
          </div>

          <Link
            href="/account"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--shell-forest)] px-4 text-sm font-semibold text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-forest-lift)]"
          >
            Open profile
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset settings to defaults?"
        description="Restores light theme, standard text size, system motion, and standard contrast on this browser."
        confirmLabel="Reset defaults"
        cancelLabel="Keep current"
        variant="primary"
        onConfirm={handleConfirmReset}
        onClose={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
