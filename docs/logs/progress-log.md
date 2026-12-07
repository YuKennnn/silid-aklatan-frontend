# Silid Aklatan Frontend — Development Progress, Prompts & Outputs Log

> Chronological record of all development prompts, locked decisions (`D-01`–`D-08`), phases, audit findings, screenshots, Git workflow steps, and verification results for the **Silid Aklatan** frontend website (Davao del Norte State College — IT415).
> Scope: tracks frontend planning, implementation, prompts, and verification history. Refers to [00-decisions.md](../00-decisions.md), [01-frontend-architecture.md](../01-frontend-architecture.md), and [02-api-contract-map.md](../02-api-contract-map.md).
> Printable A4 Word report (Arial 11, 1-inch margins, with embedded screenshots): [Silid-Aklatan-Frontend-Documentation.docx](../exports/Silid-Aklatan-Frontend-Documentation.docx).

---

## Project Context

- **Project Title:** Silid Aklatan: Web-Based Library Borrowing System
- **Course:** IT415 — Application Development and Emerging Technologies
- **Institution:** Davao del Norte State College (DNSC) Learning Resource Center
- **Course Instructor:** IT415 Course Instructor
- **Project Roles:**
  - **Me:** Frontend / Full-Stack Developer (website pages, backend integration, automated frontend tests, and Git CLI workflow)
  - **My Classmate (Backend Developer):** Project Lead and Backend Developer (FastAPI server, Supabase PostgreSQL database, Open Library book import, and Render hosting)
  - **Our Classmate (UI/UX & Docs):** UI/UX Designer and Documentation Writer (interface review, usability testing, and supporting documentation)

---

## Complete Record of Development Prompts (December 6, 2026)

All prompts given across Sessions 1 and 2 are recorded below with real personal names replaced by role references ("me", "my classmate").

### Prompt 1 — Full Project Review, Planning & Decision Interview (Session 1)
> "Scan and read the entire project first. Context is, the backend is my classmate's work and it's already finished (based on him). Now, my task is frontend. Help me review, implement, and integrate my side with best practices application for folder structure, code structure, security best practices and modern-ui and not ai-generated slop. Act as a senior developer. We'll be documenting each of our progress, prompts and outputs. After you review and read it, send me here your plan."
> *(Active modes/skills: `/plan`, `/grill-me`, `/yuken-writing-dev`, `/yuken-doc-auditor`, `/ponytail`, `/caveman`)*

### Decision Interview & Plan Approval — Locking `D-01` to `D-08` (Session 1)
- Completed an 8-question structured interview one decision at a time to lock the separate frontend folder (`D-01`), Next.js + TypeScript + Tailwind CSS v4 stack (`D-02`), DNSC Archival Library visual style and strict "borrow" wording (`D-03`), Google sign-in and hidden demo login (`D-04`), live-backend-only scope (`D-05`), `docs/` structure (`D-06`), live Render target with Vitest checks (`D-07`), and A4 Word export (`D-08`).
- Reviewed and formally approved the implementation plan before coding began.

### Prompt 2 — Manual Git & GitHub Terminal Workflow (Session 1)
> "no, wait. I cancelled it. For the github/git, leave that for me. Since i'll do cli commands for that one in the terminal. (That's also for my daily practice)"

### Prompt 3 — Formal Documentation, Screenshots & Plain Formal English (Session 1)
> "For the documentation/document file, I want you to include screenshots. For every prompts, milestones, phases, git commands, output and etc.. you may also read this pdf file for more context. inside the Proposal-and-Instructions folder. Also, make sure to use simple but formal choice of words in the documentation/google docs/word file/docs file. Avoid any complex or jargon words."

### Prompt 4 — Frontend Alignment Audit Against the December 9 Demo Planning Prompt (Session 2)
> "do you think follow progress follows this prompt?
> 'Review the Silid Aklatan project at <workspace>\Silid-Aklatan and give me a frontend plan for the December 9 demo. I own the frontend. My classmate owns the FastAPI backend. This is a read-only planning task. Return the plan in chat and wait for my approval before implementation. Scan the whole working tree. Read frontend-guide.md in full. Inspect silid-aklatan-frontend and compare the guide with the backend routes, schemas, borrowing rules, and tests in silid-aklatan-backend. The outer Git history contains an older prototype with barcode-based circulation and local database access. Use the current guide and API contracts to resolve differences. Flag any conflict that affects a screen or user action. Answer two questions first: What can I build against now? What do I still need from my classmate? Distinguish features found in source, routes confirmed on the deployment, and workflows verified with signed-in accounts. Report any verification gaps. Then propose the smallest complete frontend plan: (1) Map each user workflow to its screens and API calls... (2) Order the work so we can demonstrate one complete borrowing cycle early... (3) Capture the constraints that change UI behavior... (4) List handoff dependencies and deferred features... Use Next.js App Router on Vercel, Supabase Auth for sign-in, and FastAPI for application data. TypeScript and CSS Modules are proposed choices pending review. Cite relevant file paths and lines for consequential findings. Keep the answer concise enough to review with my classmate.'
> earlier? since, i haven't pasted this prompt to antigravity, we planned and let it do the work (which is, my mistake) i should've created a prompt."
> *(Active modes/skills: `/ponytail`, `/caveman`)*

### Prompt 5 — Revise Documentation First (All Prompts & Anonymized References) (Session 2)
> "before fixing bugs, i want you to revise the document files first. Make sure to include all the prompts. Also, stop specifying real names. You may use 'me', 'my classmate' and etc."
> *(Active modes/skills: `/ponytail`, `/caveman`, `/yuken-writing-dev`)*

![Figure 1: Development Prompts and Agreed Project Choices](../screenshots/fig-01-prompts-and-decisions.png)

---

## Phase 0 — Project Review & Planning (December 6, 2026)

### Key Findings from Reviewing the Backend
- The backend server (`https://silid-aklatan-backend.onrender.com`) is live and provides sign-in verification, user profiles, 538 imported books with Open Library covers, student borrowing, staff desk operations, and the AI book assistant.
- Three planned backend features are not built yet: Admin account management, Reports/Dashboard, and Voiding records. Per `D-05`, the frontend connects only to live endpoints and never displays fake data.
- Five core backend rules verified directly in `silid-aklatan-backend`:
  1. Call `GET /me` first after sign-in before requesting books, borrow records, or recommendations (`BR-01`, `BR-02`).
  2. Borrow records include both `pickup_until` (pickup deadline) and `is_overdue` (late flag).
  3. Omit empty `subject` filters when calling `GET /books`, and send only changed fields in `PATCH /books/{id}`.
  4. Staff request queues accept five exact statuses: `Requested`, `Ready for pickup`, `Borrowed`, `Returned`, and `Expired`.
  5. Use the word **borrow** everywhere across screens and labels (never "loan" or "lend") (`D-03`).

![Figure 2: Labeled System Architecture Diagram](../screenshots/fig-02-system-architecture.png)

---

## Phase 1 — Project Setup, Folder Structure, Sign-In & Navigation (December 6, 2026)

### Work Completed
- Configured Next.js 16, TypeScript, Tailwind CSS v4, Vitest, browser security headers (`next.config.ts`), sample settings (`.env.example`), and `docs/`.
- Built the shared API helper (`src/lib/api/`) that attaches the signed-in user's Bearer access token, omits cookies, waits up to 70 seconds while Render wakes from idle, and turns server errors into plain messages.
- Built Philippine time (`Asia/Manila`) date helpers and input checks (`src/lib/date.ts`, `src/lib/validation.ts`), covered by 18 automated Vitest unit tests.
- Built Google sign-in for `@dnsc.edu.ph` accounts, the sign-in return route (`/auth/callback`), the one-time Student ID confirmation screen (`/onboarding/student-id`), and the dark-green DNSC sidebar layout (`AppShell`).

![Figure 3: Verified Frontend Folder Organization](../screenshots/fig-03-folder-structure.png)

---

## Phase 2 — Book Catalog, Student Borrowings & AI Book Assistant (December 6, 2026)

### Work Completed
- **Catalog Search (`/catalog`):** Search by title or author phrase, filter by the 17 DNSC subjects, toggle "Show available copies only", and navigate pages while keeping filters in the address bar.
- **Book Details (`/catalog/[id]`):** Displays book cover (or custom DNSC archival cover plate when missing), live available copy count, standard 7-day borrow period, 2-day pickup window, and the **Request to Borrow** button for students.
- **My Borrowings (`/borrowings`):** Shows active holdings out of 3, highlights overdue items, displays pickup deadlines and rejection notes, switches between Active and Full History, and allows cancelling waiting requests.
- **Book Assistant (`/assistant`):** Displays a privacy reminder ("Do not type personal details"), checks message length (1 to 300 characters), marks AI reasons as AI-written and unverified, displays remaining daily requests after a reply, and links back to Catalog Search if a limit is reached.

---

## Phase 3 — Staff Circulation Desk & Catalog Management (December 6, 2026)

### Work Completed
- **Staff Access Guard (`/staff/*`):** Restricts staff routes to `librarian` and `admin` accounts; students are redirected to `/catalog`. Both roles share `/staff/desk`, `/staff/catalog`, and `/catalog`.
- **Circulation Desk (`/staff/desk`):** Displays live counts across all 5 queues (`Requested`, `Ready for pickup`, `Borrowed`, `Returned`, `Expired`) and supports Mark Ready, Hand Over (with optional Philippine due date up to 30 days ahead), Reject (with required reason), and Return (with permanent confirmation dialog).
- **Find Student & Walk-In Borrow:** Looks up a student by exact Student ID through `POST /students/find` (never placing a Student ID in the address bar) and records counter borrows with distinct feedback when a waiting request is handed over (`200` vs `201`).
- **Manage Catalog (`/staff/catalog`):** Lists active and retired books and supports Add Book, Edit Book (sending only changed fields), Retire (warning that waiting requests are rejected as `"Book retired"`), and Restore.

---

## Phase 4 — Local Screen Checks, Automated Tests & Initial Report (December 6, 2026)

### Live Interface Verification (`http://localhost:3000`, Unauthenticated Routes Only)
- Verified the public Sign-In page on desktop (`1280×800`) and mobile (`390×844`) plus the custom 404 page (`/page-not-found`) with **0 browser console errors** and **0 failed network requests**.
- Adjusted the Sign-In split breakpoint (`md:`) after screenshot review so the circulation rules panel and sign-in card sit side-by-side cleanly on laptop screens.

![Figure 5: Live Desktop Sign-In Screen (1280x800)](../screenshots/fig-05-ui-signin-desktop.png)

![Figure 6: Live Mobile Sign-In Screen (390x844)](../screenshots/fig-06-ui-signin-mobile.png)

![Figure 7: Live Custom 404 Page Not Found Screen](../screenshots/fig-07-ui-not-found.png)

### Automated Quality Checks
- **Unit Tests (`npm test`):** 3 test files, 18 of 18 tests passed, 0 warnings (mocked HTTP responses).
- **Type Check (`npm run typecheck`):** 0 errors.
- **Code Style Check (`npm run lint`):** 0 errors, 0 warnings (resolved 8 React 19 effect warnings without disabling lint rules).
- **Production Build (`npm run build`):** Compiled cleanly with Next.js 16.5.0 in 2.4 seconds; all 10 application routes built.
- **Wording & Safety Scan:** 0 uses of "loan" or "lend" in `src/`, 0 raw HTML injections, and 0 `console.*` token leaks.

![Figure 8: Automated Tests, TypeScript, and ESLint Terminal Output](../screenshots/fig-08-test-lint-typecheck-output.png)

![Figure 9: Next.js 16 Production Build Terminal Output](../screenshots/fig-09-production-build-output.png)

---

## Phase 5 — Prompt Alignment Audit & Documentation Revision (December 6, 2026)

### Alignment Review Against the December 9 Demo Prompt
- **Matches confirmed:** All 9 live workflows, backend API contracts, borrowing constraints, role boundaries, and deferred scope (`D-05`) align with `frontend-guide.md` and `silid-aklatan-backend`. No legacy barcode or local database code was carried over from the outer Git history.
- **Process and styling differences noted:** Implementation proceeded directly across Phases 1–3 rather than validating one live borrowing cycle first; Tailwind CSS v4 was locked (`D-02`) instead of CSS Modules (keep Tailwind CSS v4 and notify my classmate).
- **Verification boundary clarified:**
  - *Source-verified:* All 10 frontend routes, API helpers, validation rules, and 18 mocked unit tests.
  - *Deployment-confirmed (backend):* Endpoints matched the live Render server on 2026-12-05; pickup expiry and overdue blocks passed automated backend tests only (live time-elapsed check pending).
  - *Not yet verified live in browser:* All authenticated frontend flows (Google OAuth sign-in, `GET /me`, Student ID onboarding, catalog search, full borrow cycle, walk-in, staff catalog edits, and AI Book Assistant).

### Pre-Demo Bugs Identified (Queued Next After Documentation Revision)
1. **CSP image source (`next.config.ts`):** `img-src` allows only `https://covers.openlibrary.org`; Open Library cover URLs redirect to `archive.org` subdomains and will be blocked unless allowed.
2. **Global mid-session `401` sign-out (`src/lib/api/client.ts`):** Only initial `GET /me` signs users out on `401`; expired sessions on feature pages currently stop at an error banner instead of returning to sign-in.
3. **PKCE callback double-exchange risk (`src/lib/supabase.ts`, `src/app/auth/callback/page.tsx`):** `detectSessionInUrl: true` runs alongside a manual `exchangeCodeForSession(code)` call; simplify and verify with real Google sign-in.
4. **Desk and quick-action sync polish:** Reduce 6-request desk refreshes in `CirculationDeskView.tsx`, reload book and `GET /me/borrowings` after quick-request in `RecommenderView.tsx`, and refresh student holdings on `409` in `StudentWalkInDrawer.tsx`.

![Figure 4: Implementation Milestones and Phases](../screenshots/fig-04-milestones-phases.png)

---

## Git, GitHub & Vercel Workflow (Run Personally by Me)

Per decision `D-01`, no Git commands were executed by the assistant so that I run all Git and GitHub CLI commands personally in PowerShell following the three-branch strategy in Section 6.2 of the Silid Aklatan proposal (`main`, `dev`, and `feature/*`).

![Figure 10: Git, GitHub, and Vercel Workflow and Developer Terminal Commands](../screenshots/fig-10-git-branch-workflow.png)

---

## Academic Integrity & Generative AI Declaration

Generative AI assistance (Antigravity coding assistant) was used to help review the backend code, scaffold frontend pages, write automated tests, audit alignment against project requirements, and draft structured documentation. I reviewed all design decisions (`D-01`–`D-08`), verified the local setup, and retain full ownership of repository management, Git commands, live end-to-end testing, and final submission review.

---

## Remaining Steps Before December 9 Demo

1. **Fix the 4 Phase 5 bugs** (CSP `img-src` for Open Library redirects, global `401` sign-out, `/auth/callback` PKCE handling, and desk/assistant refresh polish) and re-run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
2. **Initialize Git and push to GitHub** inside `silid-aklatan-frontend/` (`main`, `dev`, and `feature/*` branches) and attach my terminal screenshot to Section 8 of the Word report.
3. **Run one full live signed-in borrowing cycle** on `http://localhost:3000` (`.env.local` already has `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` configured): sign in with a `@dnsc.edu.ph` student account, save Student ID, request a book, have a staff account mark it ready, hand it over, and record its return, verify catalog copy counts, and capture live screenshots for Section 6.
4. **Coordinate remaining handoff items with my classmate (Backend Developer):**
   - Assign `librarian` or `admin` role on a test `@dnsc.edu.ph` account (and share demo email/password credentials if testing demo login locally).
   - Confirm Tailwind CSS v4 + TypeScript choice and whether the temporary Student ID rule (`^[0-9-]{4,20}$`) changes before December 9 (`D-10`).
   - Optionally backdate one test record in Supabase if demonstrating overdue blocks or expired pickups live.
   - Deploy `silid-aklatan-frontend` to Vercel and send the live Vercel origin (without trailing `/`) so my classmate can add it to Render `ALLOWED_ORIGINS` and Supabase Redirect URLs (`D-09`).
