# Website Structure, Pages, Design & Safety Rules

> Explains how the Silid Aklatan frontend is organized, which pages each user role can open, how the interface looks (`D-03`), and which safety rules protect user data (`BR-01`–`BR-12`).
> Refers to [00-decisions.md](./00-decisions.md) for project choices and [02-api-contract-map.md](./02-api-contract-map.md) for backend connections.

## How the System Connects

```mermaid
flowchart LR
    subgraph Website["Silid Aklatan Website (Next.js)"]
        A["Sign-In Manager"]
        S["Navigation Sidebar"]
        F["Student and Staff Pages"]
        L["Shared Server Helper"]
    end
    subgraph Services["Connected Services"]
        SUPA["Supabase Google Sign-In (@dnsc.edu.ph)"]
        API["FastAPI Backend Server (Render)"]
        OL["Open Library Book Covers"]
    end
    A -->|"School Google Sign-In"| SUPA
    S --> F
    F --> L
    L -->|"Signed-In Token"| API
    F -->|"Load Cover Images"| OL
```

## Pages and User Access

| Page Address | Who Can Open It | Main Screen | Connected Server Actions |
| :--- | :--- | :--- | :--- |
| `/` | Anyone (signed-in users move straight to their portal) | `SignInView` | Google sign-in (`@dnsc.edu.ph`) or local-only demo sign-in |
| `/auth/callback` | Sign-in return page | `AuthCallbackPage` | Finishes Google sign-in and clears sign-in codes from the browser address bar |
| `/onboarding/student-id` | Students who have not saved a Student ID yet | `StudentIdForm` | `PUT /me/student-id` |
| `/catalog` | All signed-in students and library staff | `CatalogBrowser` | `GET /books` |
| `/catalog/[id]` | All signed-in students and library staff | `BookDetailView` | `GET /books/{id}`, `POST /borrow-requests`, `GET /me/borrowings` |
| `/borrowings` | Students only (staff are sent to `/staff/desk`) | `StudentBorrowingsView` | `GET /me/borrowings`, `POST /borrow-requests/{id}/cancel` |
| `/assistant` | Students only (staff are sent to `/staff/desk`) | `RecommenderView` | `POST /chat/recommendations`, `POST /borrow-requests` |
| `/staff/desk` | Librarians and admins (students are sent to `/catalog`) | `CirculationDeskView` | `GET /borrow-requests`, `/ready`, `/reject`, `/handover`, `/return`, `POST /students/find`, `POST /walk-ins` |
| `/staff/catalog` | Librarians and admins (students are sent to `/catalog`) | `StaffCatalogView` | `GET /books`, `POST /books`, `PATCH /books/{id}`, `/retire`, `/restore` |

## Folder Organization

```text
src/
├── app/                   # Page routes and shared page frames
├── components/
│   ├── layout/            # Sidebar navigation (AppShell) and slow-server notice (ColdStartBanner)
│   └── ui/                # Reusable pieces: BookCover, ConfirmDialog, StatusBadge, Pagination, EmptyState, ToastRegion
├── features/              # Feature screens grouped by task (auth, catalog, borrowing, assistant, staff)
└── lib/                   # Shared settings, sign-in client, constants, dates, input checks, and server helpers
```

All pages send requests through the shared helper in `src/lib/api/`. Individual pages do not call the server directly or store raw sign-in keys.

## Visual Style Tokens (`D-03`)

| Design Role | Color Value | Where It Is Used |
| :--- | :--- | :--- |
| Deep Forest Green (`--shell-forest` / `--shell-subtle`) | `#102820` / `#18382d` | Left navigation bar and top mobile header |
| Warm Paper Canvas (`--canvas-vellum` / `--plate-elevated`) | `#f5f2eb` / `#fbf9f4` | Easy-to-read daylight page background and book cards |
| Soft Stone Panel (`--panel-stone`) | `#ece7dc` | Table headers and secondary panels |
| Terracotta Accent (`--accent-primary` / `--accent-hover`) | `#a63424` / `#8b291b` | Primary action buttons and overdue warnings |
| Text Colors (`--ink-primary` / `--ink-secondary` / `--ink-muted`) | `#14201b` / `#384a42` / `#53665e` | High-contrast readable text on light paper surfaces |
| Thin Border Lines (`--seam-hairline` / `--seam-strong`) | `#cfc7b6` / `#8c8372` | Clean 1-pixel dividers and input field outlines |
| Keyboard Focus Ring (`--focus-ring`) | `#0f4c81` | Clear blue outline when moving with the Tab key |
| Typography | `Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono` | Book titles, normal text, and aligned numbers/IDs |

## Required Safety and Privacy Rules (`BR-01`–`BR-12`)

| ID | Rule | Where It Is Checked |
| :--- | :--- | :--- |
| **BR-01** | Always call `GET /me` first after sign-in before opening any book, borrow, or assistant request. | `AuthProvider` |
| **BR-02** | Read the user's official role only from `GET /me`, never from browser storage. | `AuthProvider`, route layouts |
| **BR-03** | Never print sign-in tokens to logs, never place tokens in page addresses, and do not send cookies to the backend server. | `supabase.ts`, `api/client.ts` |
| **BR-04** | Never place a Student ID in a browser address bar, link query, or browser storage. | `staff.ts` (`POST /students/find`), `StudentWalkInDialog` (`StudentWalkInDrawer.tsx`) |
| **BR-05** | Always show a confirmation window before permanent actions: saving a Student ID, recording a book return, or retiring a book. | `ConfirmDialog`, `StudentIdForm`, `CirculationDeskView`, `StaffCatalogView` |
| **BR-06** | Hide the email/password demo login form in production unless `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` is set to `true` locally. | `env.ts`, `SignInView` |
| **BR-07** | When the server says too many requests were sent (`429`), show the wait time and do not retry automatically in a loop. | `api/client.ts`, `ToastRegion` |
| **BR-08** | When access is denied (`403`), show the exact reason and do not repeat the request. | `AuthProvider`, feature views |
| **BR-09** | Display all server and AI replies as safe plain text and clearly mark AI book notes as AI-written and unverified. | `RecommenderView`, all React pages |
| **BR-10** | Show a privacy reminder above the Book Assistant input box ("Do not type personal details") and link back to Catalog Search if the assistant is unavailable. | `RecommenderView` |
| **BR-11** | Load book covers only when visible on screen, show a custom book cover plate when a cover is missing, and credit Open Library in the footer. | `BookCover`, `AppShell` |
| **BR-12** | Apply strict browser security headers to block untrusted scripts and prevent the site from being embedded inside other websites. | `next.config.ts` |
