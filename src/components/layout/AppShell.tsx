"use client";

import {
  BookMarked,
  BookOpen,
  ClipboardList,
  Compass,
  Library,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { OPEN_LIBRARY_BASE_URL } from "@/lib/constants";
import type { Profile } from "@/lib/types";
import { ColdStartBanner } from "./ColdStartBanner";

interface NavItem {
  href: string;
  label: string;
  icon: typeof BookOpen;
}

const STUDENT_NAV: NavItem[] = [
  { href: "/catalog", label: "Catalog", icon: BookOpen },
  { href: "/borrowings", label: "My Borrowings", icon: BookMarked },
  { href: "/assistant", label: "Book Assistant", icon: Compass },
];

const STAFF_NAV: NavItem[] = [
  { href: "/staff/desk", label: "Circulation Desk", icon: ClipboardList },
  { href: "/staff/catalog", label: "Manage Catalog", icon: Library },
  { href: "/catalog", label: "Browse Catalog", icon: BookOpen },
];

function getInitials(name: string | null | undefined, email: string): string {
  const source = (name || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

interface AppShellProps {
  profile: Profile;
  onSignOut: () => Promise<void>;
  children: ReactNode;
}

export function AppShell({ profile, onSignOut, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isStaff = profile.role === "librarian" || profile.role === "admin";
  const navItems = isStaff ? STAFF_NAV : STUDENT_NAV;
  const homeHref = isStaff ? "/staff/desk" : "/catalog";
  const initials = getInitials(profile.name, profile.email);
  const displayName = profile.name?.trim() || profile.email;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas-vellum)] lg:flex-row">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 rounded-lg bg-[var(--shell-forest)] px-4 py-2 text-sm font-semibold text-[var(--shell-ink)]"
      >
        Skip to main content
      </a>

      {/* Mobile Top Bar */}
      <header className="forest-canvas flex items-center justify-between border-b border-[var(--shell-border)] px-4 py-3 text-[var(--shell-ink)] lg:hidden">
        <Link href={homeHref} className="inline-flex items-center gap-2.5">
          <BrandMark className="h-6 w-6 shrink-0 text-[var(--shell-ink)]" />
          <span className="font-serif text-lg leading-none font-semibold tracking-tight whitespace-nowrap">
            Silid Aklatan
          </span>
        </Link>
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-subtle)]"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="border-b border-[var(--shell-border)] bg-[var(--shell-forest)] px-3 py-3 text-[var(--shell-ink)] lg:hidden"
        >
          <nav aria-label="Primary">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[var(--shell-active)] text-[var(--shell-ink)]"
                          : "text-[var(--shell-muted)] hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--shell-border)] px-2 pt-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--shell-active)] text-xs font-semibold text-[var(--shell-ink)]"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p
                  className={`truncate text-sm font-medium text-[var(--shell-ink)] ${
                    profile.name ? "capitalize" : ""
                  }`}
                >
                  {displayName}
                </p>
                <p className="truncate text-xs text-[var(--shell-muted)]">
                  <span className="capitalize">{profile.role}</span>
                  {profile.student_id ? (
                    <>
                      {" · "}
                      <span className="tabular font-mono">{profile.student_id}</span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[var(--shell-muted)] transition-colors hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)] disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      ) : null}

      {/* Desktop Archival Pine Rail */}
      <aside className="forest-canvas hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:text-[var(--shell-ink)]">
        <div className="sticky top-0 flex h-dvh flex-col justify-between">
          <div>
            <div className="px-5 pt-6 pb-5">
              <Link href={homeHref} className="inline-flex items-center gap-2.5">
                <BrandMark className="h-6 w-6 shrink-0 text-[var(--shell-ink)]" />
                <span className="font-serif text-[1.3rem] leading-none font-semibold tracking-tight whitespace-nowrap text-[var(--shell-ink)]">
                  Silid Aklatan
                </span>
              </Link>
            </div>

            <nav aria-label="Primary" className="px-3 pt-2">
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                          active
                            ? "bg-[var(--shell-active)] text-[var(--shell-ink)]"
                            : "text-[var(--shell-muted)] hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div className="border-t border-[var(--shell-border)] px-3 py-4">
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--shell-active)] text-xs font-semibold text-[var(--shell-ink)]"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm leading-tight font-medium text-[var(--shell-ink)] ${
                    profile.name ? "capitalize" : ""
                  }`}
                >
                  {displayName}
                </p>
                <p className="mt-0.5 truncate text-xs leading-tight text-[var(--shell-muted)]">
                  <span className="capitalize">{profile.role}</span>
                  {profile.student_id ? (
                    <>
                      {" · "}
                      <span className="tabular font-mono">{profile.student_id}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                aria-label={signingOut ? "Signing out" : "Sign out"}
                title="Sign out"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--shell-muted)] transition-colors hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)] disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Daylight Reading Canvas */}
      <div className="flex min-w-0 flex-1 flex-col">
        <ColdStartBanner />
        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-9 lg:py-7"
        >
          {children}
        </main>
        <footer className="border-t border-[var(--seam-hairline)] px-4 py-3 text-xs text-[var(--ink-muted)] sm:px-6 lg:px-9">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>DNSC Learning Resource Center</span>
            <span>
              Covers by{" "}
              <a
                href={OPEN_LIBRARY_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--seam-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
              >
                Open Library
              </a>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
