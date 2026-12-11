"use client";

import {
  BookMarked,
  BookOpen,
  BookText,
  ChevronRight,
  ClipboardList,
  Compass,
  History,
  Library,
  LogOut,
  Menu,
  SlidersHorizontal,
  Users,
  UserSearch,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { OPEN_LIBRARY_BASE_URL } from "@/lib/constants";
import { subscribePreferences } from "@/lib/preferences";
import type { Profile } from "@/lib/types";
import { ColdStartBanner } from "./ColdStartBanner";

interface NavItem {
  href: string;
  label: string;
  icon: typeof BookOpen;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const STUDENT_NAV_GROUPS: NavGroup[] = [
  {
    heading: "Library",
    items: [
      { href: "/catalog", label: "Catalog", icon: BookOpen },
      { href: "/borrowings", label: "My Borrowings", icon: BookMarked },
      { href: "/assistant", label: "Book Assistant", icon: Compass },
    ],
  },
  {
    heading: "Preferences & Info",
    items: [
      { href: "/settings", label: "Settings", icon: SlidersHorizontal },
      { href: "/rules", label: "Library Rules", icon: BookText },
    ],
  },
];

const LIBRARIAN_NAV_GROUPS: NavGroup[] = [
  {
    heading: "Operations",
    items: [
      { href: "/staff/desk", label: "Circulation Desk", icon: ClipboardList },
      { href: "/staff/walk-in", label: "Walk-In & Lookup", icon: UserSearch },
      { href: "/staff/catalog", label: "Manage Catalog", icon: Library },
      { href: "/staff/accounts", label: "Student Accounts", icon: Users },
      { href: "/catalog", label: "Browse Catalog", icon: BookOpen },
    ],
  },
  {
    heading: "Preferences & Info",
    items: [
      { href: "/settings", label: "Settings", icon: SlidersHorizontal },
      { href: "/rules", label: "Library Rules", icon: BookText },
    ],
  },
];

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    heading: "Administration",
    items: [
      { href: "/staff/accounts", label: "Manage Accounts", icon: Users },
      { href: "/admin/changes", label: "Change Log", icon: History },
    ],
  },
  {
    heading: "Oversight",
    items: [
      { href: "/staff/desk", label: "Borrow Requests", icon: ClipboardList },
      { href: "/catalog", label: "Catalog", icon: BookOpen },
    ],
  },
  {
    heading: "Preferences & Info",
    items: [
      { href: "/settings", label: "Settings", icon: SlidersHorizontal },
      { href: "/rules", label: "Library Rules", icon: BookText },
    ],
  },
];

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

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

function NavGroupsList({
  groups,
  pathname,
  onNavigate,
}: {
  groups: NavGroup[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.heading}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[var(--shell-muted)]/80 uppercase">
            {group.heading}
          </p>
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                      active
                        ? "bg-[var(--shell-active)] font-semibold text-[var(--shell-ink)] ring-1 ring-white/15 ring-inset"
                        : "font-medium text-[var(--shell-muted)] hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ProfileFooter({
  profile,
  isStaff,
  initials,
  displayName,
  accountActive,
  signingOut,
  onNavigate,
  onSignOutClick,
}: {
  profile: Profile;
  isStaff: boolean;
  initials: string;
  displayName: string;
  accountActive: boolean;
  signingOut: boolean;
  onNavigate?: () => void;
  onSignOutClick: () => void;
}) {
  const accountLabel = isStaff ? "Account & System" : "Account & Session";

  return (
    <div className="border-t border-[var(--shell-border)] px-3 py-3.5">
      <div className="flex items-center gap-1.5">
        <Link
          href="/account"
          onClick={onNavigate}
          aria-label={`Open ${accountLabel}`}
          title={accountLabel}
          aria-current={accountActive ? "page" : undefined}
          className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors ${
            accountActive
              ? "bg-[var(--shell-active)] ring-1 ring-white/15 ring-inset"
              : "hover:bg-[var(--shell-subtle)]"
          }`}
        >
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
          <ChevronRight
            className="h-3.5 w-3.5 shrink-0 text-[var(--shell-muted)]/75"
            aria-hidden="true"
          />
        </Link>

        <button
          type="button"
          disabled={signingOut}
          onClick={onSignOutClick}
          aria-label={signingOut ? "Signing out" : "Sign out"}
          title="Sign out"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--shell-muted)] transition-colors hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)] disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface AppShellProps {
  profile: Profile;
  onSignOut: () => Promise<void>;
  children: ReactNode;
}

export function AppShell({ profile, onSignOut, children }: AppShellProps) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isAdmin = profile.role === "admin";
  const isLibrarian = profile.role === "librarian";
  const isStaff = isAdmin || isLibrarian;
  const navGroups = isAdmin
    ? ADMIN_NAV_GROUPS
    : isLibrarian
      ? LIBRARIAN_NAV_GROUPS
      : STUDENT_NAV_GROUPS;
  const homeHref = isAdmin ? "/staff/accounts" : isLibrarian ? "/staff/desk" : "/catalog";
  const portalLabel = isAdmin
    ? "Admin Portal"
    : isLibrarian
      ? "Librarian Portal"
      : "Student Portal";
  const initials = getInitials(profile.name, profile.email);
  const displayName = profile.name?.trim() || profile.email;
  const accountActive = isRouteActive(pathname, "/account");

  const closeMobileDrawer = useCallback(() => {
    const dialog = drawerRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setMobileMenuOpen(false);
  }, []);

  const openMobileDrawer = useCallback(() => {
    const dialog = drawerRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    setMobileMenuOpen(true);
  }, []);

  // Ensure mobile drawer closes whenever route changes (including browser back/forward).
  useEffect(() => {
    const dialog = drawerRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, [pathname]);

  // Keep theme and accessibility attributes synced across open browser tabs.
  useEffect(() => {
    return subscribePreferences(() => {});
  }, []);

  function requestSignOut() {
    closeMobileDrawer();
    setSignOutConfirmOpen(true);
  }

  async function handleConfirmSignOut() {
    setSigningOut(true);
    try {
      await onSignOut();
      setSignOutConfirmOpen(false);
    } finally {
      setSigningOut(false);
    }
  }

  function isPointerOutsideDrawer(clientX: number, clientY: number): boolean {
    const dialog = drawerRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    );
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
          aria-label="Open menu"
          onClick={openMobileDrawer}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--shell-ink)] transition-colors hover:bg-[var(--shell-subtle)]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Mobile Native Top-Layer Drawer (<dialog>) */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Mobile navigation"
        className="nav-drawer-dialog lg:hidden"
        onClose={() => setMobileMenuOpen(false)}
        onPointerDown={(event) => {
          pressedOutsideRef.current = isPointerOutsideDrawer(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          if (
            pressedOutsideRef.current &&
            isPointerOutsideDrawer(event.clientX, event.clientY)
          ) {
            closeMobileDrawer();
          }
          pressedOutsideRef.current = false;
        }}
      >
        <div className="forest-canvas flex h-full flex-col justify-between">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--shell-border)] px-4 py-3.5">
              <Link
                href={homeHref}
                onClick={closeMobileDrawer}
                className="inline-flex items-center gap-2.5"
              >
                <BrandMark className="h-6 w-6 shrink-0 text-[var(--shell-ink)]" />
                <div>
                  <span className="block font-serif text-lg leading-none font-semibold tracking-tight whitespace-nowrap text-[var(--shell-ink)]">
                    Silid Aklatan
                  </span>
                  <span className="mt-1 block text-[11px] leading-none text-[var(--shell-muted)]">
                    {portalLabel}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                autoFocus
                onClick={closeMobileDrawer}
                aria-label="Close menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--shell-muted)] transition-colors hover:bg-[var(--shell-subtle)] hover:text-[var(--shell-ink)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile primary" className="px-3 py-4">
              <NavGroupsList
                groups={navGroups}
                pathname={pathname}
                onNavigate={closeMobileDrawer}
              />
            </nav>
          </div>

          <ProfileFooter
            profile={profile}
            isStaff={isStaff}
            initials={initials}
            displayName={displayName}
            accountActive={accountActive}
            signingOut={signingOut}
            onNavigate={closeMobileDrawer}
            onSignOutClick={requestSignOut}
          />
        </div>
      </dialog>

      {/* Desktop Archival Pine Rail */}
      <aside className="forest-canvas hidden border-r border-[var(--shell-border)] lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:text-[var(--shell-ink)]">
        <div className="sticky top-0 flex h-dvh flex-col justify-between">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-5 pt-6 pb-5">
              <Link href={homeHref} className="inline-flex items-center gap-2.5">
                <BrandMark className="h-6 w-6 shrink-0 text-[var(--shell-ink)]" />
                <div>
                  <span className="block font-serif text-[1.3rem] leading-none font-semibold tracking-tight whitespace-nowrap text-[var(--shell-ink)]">
                    Silid Aklatan
                  </span>
                  <span className="mt-1 block text-[11px] leading-none text-[var(--shell-muted)]">
                    {portalLabel}
                  </span>
                </div>
              </Link>
            </div>

            <nav aria-label="Primary" className="px-3 pt-1 pb-4">
              <NavGroupsList groups={navGroups} pathname={pathname} />
            </nav>
          </div>

          <ProfileFooter
            profile={profile}
            isStaff={isStaff}
            initials={initials}
            displayName={displayName}
            accountActive={accountActive}
            signingOut={signingOut}
            onSignOutClick={requestSignOut}
          />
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
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/rules"
                className="underline decoration-[var(--seam-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
              >
                Library rules
              </Link>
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
          </div>
        </footer>
      </div>

      <ConfirmDialog
        open={signOutConfirmOpen}
        title="Sign out of Silid Aklatan?"
        description="You will need to sign in again with your @dnsc.edu.ph Google account to continue."
        confirmLabel="Sign out"
        loadingLabel="Signing out..."
        cancelLabel="Stay signed in"
        variant="danger"
        isLoading={signingOut}
        details={
          <div className="rounded-lg bg-[var(--canvas-vellum)] px-4 py-3 text-sm">
            <p
              className={`font-medium text-[var(--ink-primary)] ${
                profile.name ? "capitalize" : ""
              }`}
            >
              {displayName}
            </p>
            <p className="text-xs text-[var(--ink-muted)]">{profile.email}</p>
          </div>
        }
        onConfirm={() => void handleConfirmSignOut()}
        onClose={() => setSignOutConfirmOpen(false)}
      />
    </div>
  );
}
