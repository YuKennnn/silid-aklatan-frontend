# Silid Aklatan Frontend

Web-based library borrowing portal for the **Davao del Norte State College (DNSC) Learning Resource Center**, built with Next.js (App Router), TypeScript, and Tailwind CSS v4 against the FastAPI backend (`silid-aklatan-backend`).

## Requirements

- Node.js 20+ (developed on Node 24) and npm
- Supabase publishable key from the DNSC Supabase project (`lmexltbreykhdjcikdpo`)

## Local Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Create `.env.local` from `.env.example` and paste `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Optional: set `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true` in `.env.local` **only** when testing email/password demo accounts locally. Never enable it in production.
3. Run the development server on `http://localhost:3000` (required for backend CORS and Supabase OAuth redirects):
   ```powershell
   npm run dev
   ```

## Quality Gates

```powershell
npm test           # Vitest unit tests (API client, validation, Asia/Manila dates)
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint (Next.js core-web-vitals + TypeScript)
npm run build      # Production Next.js build
```

## Documentation

Engineering specs, locked decisions, API contract mappings, and the milestone progress log live in [`docs/README.md`](./docs/README.md).

## Deployment (Vercel)

1. Push this directory as its own repository and import it into Vercel.
2. Add environment variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_API_URL` (`https://silid-aklatan-backend.onrender.com`)
   - Omit `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` (or keep `false`).
3. Send the deployed Vercel origin (without trailing `/`) to the backend maintainer to add to Render `ALLOWED_ORIGINS` and Supabase Redirect URLs.
