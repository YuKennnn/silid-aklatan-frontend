# Project Decisions Log

> Official record of all agreed choices for the Silid Aklatan frontend website.
> All pages, code, and reports follow every row marked `Locked`.

## Recorded Decisions

| ID | Topic | Choices Reviewed | Agreed Choice | Status |
| :--- | :--- | :--- | :--- | :---: |
| **D-01** | Code Folder and Git Control | Separate Git repository in `silid-aklatan-frontend/`, shared root repository, or plain folder | Use a separate Git repository inside `silid-aklatan-frontend/`. I run all Git and GitHub terminal commands personally for daily practice. | Locked |
| **D-02** | Website Tools and Styling | Next.js + TypeScript + Tailwind CSS + built-in browser dialogs, external UI kit, or plain CSS files | Build with Next.js (App Router), TypeScript, Tailwind CSS v4, custom color variables, built-in browser `<dialog>` windows, and `lucide-react` icons. | Locked |
| **D-03** | Visual Style and Wording | DNSC Archival Library theme (`#102820` dark green, `#f5f2eb` warm paper, `#a63424` deep red), bright green theme, or custom theme | Use the DNSC Archival Library theme with dark forest green navigation, warm glare-free paper backgrounds, clear readable fonts, and real book covers. Always use the word **borrow** (never "loan" or "lend"). | Locked |
| **D-04** | Sign-In and Test Accounts | Direct Supabase Google sign-in in the browser vs. server cookie sign-in | Use Supabase Google sign-in directly in the browser for `@dnsc.edu.ph` accounts, load the user's official role from `GET /me`, and hide the email/password demo form unless `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true` in local development. | Locked |
| **D-05** | Included Features | Live backend features only vs. placeholder pages vs. fake sample pages | Build 100% of the features that are live on the backend server. Do not add fake or unbuilt Admin Account, Report, or Void pages. Staff desk counters show real live counts only. | Locked |
| **D-06** | Documentation Organization | Full `docs/` folder inside `silid-aklatan-frontend/`, two short files, or outside folder | Keep organized Markdown documents (`README.md`, `00-decisions.md`, `01-frontend-architecture.md`, `02-api-contract-map.md`, `logs/progress-log.md`) inside `silid-aklatan-frontend/docs/` and check them regularly for accuracy. | Locked |
| **D-07** | Backend Server and Testing | Connect to the live Render backend + automated Vitest checks vs. local database vs. no tests | Connect to the live backend (`https://silid-aklatan-backend.onrender.com`) using `.env.local`, and verify code quality with Vitest unit tests, TypeScript checks, ESLint checks, and a full production build. | Locked |
| **D-08** | Reviewable Document File | Google Docs export, Word (`.docx`) file, or both | Keep `docs/logs/progress-log.md` as the main text record and export a formatted A4 Word document (Arial 11, 1-inch margins, with screenshots) ready for Microsoft Word or upload to Google Docs. | Locked |
| **D-09** | Live Website Address (Vercel) | Waiting for first Vercel deployment; share final origin with my classmate (Backend Developer) for `ALLOWED_ORIGINS` and Supabase redirects | — | Open |
| **D-10** | Official DNSC Student ID Format | Current temporary rule: 4 to 20 digits and dashes (`^[0-9-]{4,20}$`) | — | Open |
