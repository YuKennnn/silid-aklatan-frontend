# Silid Aklatan: Frontend Guide

**For:** Kenneth (frontend)
**From:** Joseph (backend)
**Last updated:** 2026-12-08

This is a living document. It lists what you can build against **today** and what is **planned**. Do not treat a planned item as an API that exists.

## Where the backend is (2026-12-08)
**The backend is not fully finished,** but everything marked live below is ready for your pages. The live API's list of endpoints matched this guide on 2026-12-08.

| Part | State |
|---|---|
| Sign-in, profiles, roles, student ID | Live |
| Catalog search with 538 imported books, and staff catalog changes | Live |
| Student borrowing: request, cancel, My Borrowings | Live |
| Staff borrowing: list, ready, reject, hand over, find a student, walk-in, return | Live |
| Chatbot and rate limits | Live |
| Pickup expiry and the overdue block | Live. Passes automated tests; the check on the live server waits for the dates to pass. |
| Separate librarian and admin access; account search, role changes, student ID fixes, change log | **Live since 2026-12-08.** See section 5. Signed-in checks with real admin and librarian accounts are not done yet. |
| Turning accounts on or off, dashboard, reports | **Not built.** Only if time remains. |
| Voiding a record, extra history | **Not built.** Only if time remains. |
| Final testing before December 9 | Not done yet |

**What I need from you:** your Vercel address as soon as it exists, the language and styling you chose, and any page that needs something the API does not give.

## 1. The project
A web-based library borrowing system that replaces the paper logbook. It is a demo with seeded data. The users are DNSC students, librarians, and admins.

| Part | Choice |
|---|---|
| Frontend | Next.js (App Router), pages only, hosted on Vercel. Language and styling are still to be decided by the team (TypeScript and Tailwind were suggested). |
| Backend | FastAPI on Render, in its own repository |
| Sign-in | Supabase Auth with Google |
| Database | PostgreSQL on Supabase. **Only the backend reads and writes it.** |

The frontend uses Supabase for **sign-in only**. All data comes from the backend API. The Supabase table API is off.

## 2. Addresses and settings

| What | Value |
|---|---|
| Live API | `https://silid-aklatan-backend.onrender.com` |
| Live API reference (try endpoints here) | `https://silid-aklatan-backend.onrender.com/docs` |
| Supabase Project URL | `https://lmexltbreykhdjcikdpo.supabase.co` |
| Supabase publishable key | Ask Joseph, or find it in the Supabase project's API keys page |

Suggested `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://lmexltbreykhdjcikdpo.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_API_URL=https://silid-aklatan-backend.onrender.com
```

**Never** put the Supabase secret (service role) key, the Google client secret, or the database address in the frontend or in Git.

**Run your app on `http://localhost:3000`.** The live API accepts browser calls from it (checked on 2026-12-04), and Supabase allows redirects to `http://localhost:3000/**`. When the Vercel address exists, send it to Joseph. It must be added to the API's `ALLOWED_ORIGINS` and to Supabase's redirect URLs.

**The API sleeps** after 15 minutes without traffic, and the first request then takes about a minute. Show a loading state, and do not treat a slow first call as an error.

## 3. Sign-in

Only `@dnsc.edu.ph` accounts work. Subdomains such as `@student.dnsc.edu.ph` are refused. The Google consent screen is Internal, so outside Google accounts should be stopped by Google. Supabase also refuses to create an account for an outside address (checked on 2026-12-05).

The examples use `@supabase/supabase-js`. They follow the Supabase docs read through Context7 on 2026-12-04, but they have not been run in a frontend yet. If you want server-side sessions in Next.js, read Supabase's `@supabase/ssr` guide, which adds an `/auth/callback` route.

```ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
)

// "Sign in with Google" button
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: { redirectTo: `${window.location.origin}/` },
})

// Sign out
await supabase.auth.signOut()
```

### Calling the API
Send the Supabase **access token** with every protected request. Do not use cookies for the API.

```ts
export async function api(path: string, init: RequestInit = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body) headers.set('Content-Type', 'application/json')

  return fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, { ...init, headers })
}
```

Never log the token or put it in a page address.

### Demo accounts (ask Joseph)
Demo users will sign in with email and password (`supabase.auth.signInWithPassword`). Build a small form for them, and **hide it in production**. Real students use only the Google button. Only a demo student has been used so far, and more demo accounts are not made yet. Ask Joseph when you need one.

Until then, test with your own `@dnsc.edu.ph` account. A new account starts as a student. To test the staff pages, ask Joseph to change your role. An admin can now do this from your account pages. An admin cannot change their own role, so you will need two accounts to test both staff roles.

## 4. Roles

| Role | Can do |
|---|---|
| `student` | Search books, request them, cancel a pending request, see their own records, use the chatbot |
| `librarian` | Manage the catalog, handle requests, borrows, and returns. Find students and fix their student ID. A daily dashboard is planned, not built. |
| `admin` | Find accounts, change roles, fix student IDs, and read the change log. Can **view** the catalog (with retired books) and the borrow request list, but cannot change books or records. Reports are planned, not built. |

**Live since 2026-12-08:** an admin gets `403` on the desk and catalog changes, so test those pages with a librarian account. Show admins the catalog and the request list without the change buttons.

Get the role from `GET /me`, never from the Supabase token. Hiding a button is only for convenience: the backend checks every request.

## 5. Endpoints available now

| Method and path | Sign-in | What it does |
|---|---|---|
| `GET /health` | No | `200` when the server is running |
| `GET /health/db` | No | `200` when the database works, `503` when not |
| `GET /auth/me` | Yes | Returns `user_id` and `email`. A sign-in check only. |
| `GET /me` | Yes | The caller's profile. The first call creates it. |
| `PUT /me/student-id` | Yes, students | Saves the student ID, one time only |
| `GET /books`, `GET /books/{id}` | Yes | Search and read the catalog, see below |
| Other `/books` endpoints | Yes, librarians | Catalog management, see below |
| `POST /borrow-requests` | Yes, students | Request one book, see below |
| `POST /borrow-requests/{id}/cancel` | Yes, students | Cancel a request |
| `GET /me/borrowings` | Yes, students | My Borrowings |
| `GET /borrow-requests` | Yes, librarians and admins | List requests and records, see below |
| `POST /borrow-requests/{id}/ready`, `/reject`, `/handover` | Yes, librarians | Handle requests, see below |
| `POST /borrow-requests/{id}/return` | Yes, librarians | Record a return |
| `POST /students/find`, `POST /walk-ins` | Yes, librarians | Find a student and borrow at the desk |
| `POST /accounts/search`, `PUT /accounts/{user_id}/student-id` | Yes, librarians and admins | Find accounts and fix a student ID, see below |
| `PUT /accounts/{user_id}/role`, `GET /account-changes` | Yes, admins | Change a role and read the change log, see below |
| `POST /chat/recommendations` | Yes, students | Chatbot book recommendations, see below |

### `GET /me`

```json
{
  "user_id": "00000000-0000-0000-0000-000000000000",
  "email": "name@dnsc.edu.ph",
  "name": "Sample Student",
  "role": "student",
  "student_id": null,
  "needs_student_id": true
}
```

`name` and `student_id` can be `null`.

### `PUT /me/student-id`
Call `GET /me` at least once before this.

```json
{ "student_id": "2023-00123" }
```

4 to 20 characters, digits and dashes only. Spaces at the start and end are removed. This rule is temporary until the real DNSC format is confirmed. On success it returns the same shape as `GET /me`.

Why the student types it: this is the student's real school ID, the number on their DNSC ID card. The app does not generate it, because sign-in only gives an email and name. Librarians use it to find a student at the desk (`POST /students/find`, walk-ins) by reading the card, so a number made up by the app would not match. Staff (`librarian`, `admin`) do not have one, so `null` is normal for them.

### Flow after sign-in
1. Call `GET /me`.
2. If `needs_student_id` is `true`, show the one-time student ID form. Ask the user to check it, because they cannot change it later.
3. Otherwise, show the pages for their `role`.

### Search (every role)
**Status:** live since 2026-12-04. Checked on the live server as an admin and as a student. The live catalog has 538 books imported from Open Library, plus 1 test book.

`GET /books?q=data&subject=Mathematics&available_only=true&page=1&page_size=20`

| Input (all optional) | Meaning |
|---|---|
| `q` | Text found anywhere in the title or the author, ignoring capital letters. Up to 300 characters. It is matched as one piece, so `martin clean` finds nothing for Clean Code by Robert C. Martin. |
| `subject` | One subject from the list below. Leave it out for all subjects; do not send it empty (`422`). |
| `available_only` | `true` shows only books with a copy available |
| `page`, `page_size` | Start at 1. 20 a page by default, at most 100. |

- Every book has `copies_available`: 5 minus the copies being held, or 0 when retired.
- Students never get retired books, and `GET /books/{id}` for one is `404`. Staff get them, marked `is_retired`.
- No matches is `200` with an empty `items`. `total` counts all matches.
- A student does not need a student ID to search, but needs a profile (call `GET /me` first, or `409`).
- Encode the inputs, for example with `URLSearchParams`.
- Covers: if a book has a `cover_id`, load `https://covers.openlibrary.org/b/id/{cover_id}-M.jpg`. Show your own placeholder if `cover_id` is empty or the image does not load; adding `?default=false` makes a missing cover return an error instead of a blank image. Books added by staff have no cover.
- Link back to Open Library in the footer or on an About page. Do not download or bulk fetch the covers.

### Catalog changes (librarians only)
**Status:** live since 2026-12-04.

| Method and path | Does | Success |
|---|---|---|
| `POST /books` with `title`, `author`, `subject` | Add a book | `201` |
| `PATCH /books/{id}` with any of `title`, `author`, `subject` | Edit | `200` |
| `POST /books/{id}/retire` | Retire. Repeating it changes nothing. | `200` |
| `POST /books/{id}/restore` | Bring back. Repeating it changes nothing. | `200` |

A book has `id`, `title`, `author`, `subject`, `copies_total` (always 5), `is_retired`, `ol_work_key`, and `cover_id`. The list returns `items`, `total`, `page`, and `page_size`.

Title and author are 1 to 300 characters, and extra spaces are removed. Two books cannot have the same title and author, ignoring capital letters, even if one is retired (`409`). Unknown fields are refused (`422`). An unknown book is `404`. There is no delete.

Subjects, for the drop-down:
- Computing and Information Technology
- Education and Teaching
- English and Literature
- Mathematics
- General Science
- Technology and Livelihood Education
- Physical Education and Sports
- Communication
- Marine Biology and Fisheries
- Agriculture and Forestry
- Food Technology
- Public Administration
- Criminology
- Disaster Management
- Entrepreneurship and Business
- Social Work
- Tourism and Hospitality

### Borrowing (students only)
**Status:** live since 2026-12-04. Checked on the live server with a student account.

| Method and path | Does | Success |
|---|---|---|
| `POST /borrow-requests` with `{"book_id": 12}` | Request one book | `201` with the record |
| `POST /borrow-requests/{id}/cancel` | Cancel a `Requested` or `Ready for pickup` record. Repeating it is fine. | `200` with the record |
| `GET /me/borrowings?active=true&page=1&page_size=20` | My Borrowings, newest first. Leave `active` out for the whole history. | `200` with `items`, `total`, `page`, `page_size` |

A record looks like this. Times that have not happened are `null`. Times include a time zone, so show them in local time.

```json
{
  "id": 1,
  "status": "Requested",
  "created_at": "2026-12-04T09:08:00.000000Z",
  "requested_at": "2026-12-04T09:08:00.000000Z",
  "ready_at": null,
  "borrowed_at": null,
  "due_at": null,
  "returned_at": null,
  "reason": null,
  "book": { "id": 322, "title": "Advances in marine biology", "author": "Sample Author", "cover_id": null }
}
```

`status` is exactly one of `Requested`, `Ready for pickup`, `Borrowed`, `Returned`, `Cancelled`, `Rejected`, `Expired`, or `Voided`.

- A student needs a saved student ID before requesting. If `needs_student_id` is `true`, show that form first.
- To request several books, call once for each book and show each result.
- Disable the request button when `copies_available` is `0`. Still handle the refusal, because someone else may take the last copy first.
- After a request or a cancel, load the book and My Borrowings again, so the numbers stay right.
- Every record has `pickup_until` (the last moment to pick up, only while `Ready for pickup`, otherwise `null`) and `is_overdue` (`true` or `false`). Show both. A student with an overdue book gets `409` `Return your overdue book first` when requesting; staff get `409` `The student has an overdue book` on a handover or walk-in. Staff may also list `status=Expired`.
- A student can hold at most 3 books and 1 copy of a title. `GET /me/borrowings?active=true` tells you how many they hold.
- Show the `detail` of a refusal: `Save your student ID first` (`409`), `Book not found` (`404`), `You already have this book`, `You can have at most 3 books at a time`, `No copy of this book is left`, `This record cannot be cancelled` (all `409`), and `Borrow record not found` (`404`).
- Offer the cancel button only for `Requested` and `Ready for pickup`.
- A `Rejected` record can carry a `reason`, such as `Book retired`.
- Staff get `403` on all three.

### Staff borrowing (librarians; admins may only list)
**Status:** live since 2026-12-05. Checked on the live server with an admin account and a demo student.

| Method and path | Does | Success |
|---|---|---|
| `GET /borrow-requests?status=Requested&page=1&page_size=20` | Oldest first. `status` is `Requested`, `Ready for pickup`, `Borrowed`, `Returned` (newest return first), or `Expired`. | `200` with `items`, `total`, `page`, `page_size` |
| `POST /borrow-requests/{id}/ready` | Mark ready for pickup | `200` |
| `POST /borrow-requests/{id}/reject` with `{"reason": "..."}` | Reject. The reason is needed, 1 to 300 characters. | `200` |
| `POST /borrow-requests/{id}/handover` with `{"due_date": "2026-12-12"}` or no body | Give out the book | `200` |
| `POST /borrow-requests/{id}/return`, no body | Record that the book came back | `200` |
| `POST /students/find` with `{"student_id": "2023-00123"}` | The student and the books they hold | `200` with `name`, `student_id`, `is_active`, `records` |
| `POST /walk-ins` with `student_id`, `book_id`, optional `due_date` | Borrow at the desk | `201` new record, `200` when a waiting request was handed over |

- Staff records are the student's record shape plus `student` (`name`, `student_id`). No email.
- `name` and `student_id` can be `null`.
- A requested book may be handed over without marking it ready.
- `due_date` is a day in the Philippines, from today to 30 days ahead. Left out, it is 7 days after today. `due_at` in the answer is the end of that day.
- Never put a student ID in a page address.
- Refusals show their `detail`: `Borrow record not found`, `No student with this student ID`, `Book not found` (`404`); `Only a requested record can be marked ready`, `This record cannot be rejected`, `This record cannot be handed over`, `This account is not an active student`, `The due date must be from today to 30 days from today`, `The student already has this book`, `The student already has 3 books`, `No copy of this book is left` (`409`).
- A `409` can mean another staff member acted first. Load the list again.
- Only a `Borrowed` record can be returned; others answer `409` `Only a borrowed record can be returned`. A return cannot be undone, so ask staff to confirm before sending it.

### Chatbot (students only)
**Status:** live since 2026-12-05. Checked on the live server with a demo student.

`POST /chat/recommendations` with `{"message": "I want a book about fish farming"}`. The message is 1 to 300 characters.

```json
{
  "recommendations": [{ "book": { "id": 1, "title": "...", "copies_available": 5 }, "reason": "..." }],
  "message": null,
  "remaining_today": 4
}
```

- `book` has the same fields as in search. There are at most 3 books.
- When `recommendations` is empty, show `message`.
- Each student has 5 requests a day, starting again at midnight Philippine time. A search with no match, and a failed AI call, do not count.
- A student may send 3 messages a minute: `429` `Too many chatbot messages. Please wait a moment.`
- Everyone together has 50 a day, starting again at 8:00 AM Philippine time: `503` `The chatbot has reached today's limit for everyone. Use catalog search.` This can happen while `remaining_today` is above 0.
- `429` `You have used today's 5 chatbot requests`. `503` `The chatbot is not available right now. Use catalog search.` Show the text and link to search.
- Staff get `403`. A student ID is not needed.
- Show a note by the box: do not type personal details.
- The `reason` is written by AI and can be wrong. Label it that way.
- Each request is on its own. There is no chat history, and an answer can take several seconds, so show a loading state and block double sending.

### Accounts (librarians and admins)
**Status:** live since 2026-12-08. The live server lists all four endpoints and refuses them without sign-in. Signed-in checks with real admin and librarian accounts are not done yet.

A sample account:

```json
{
  "user_id": "3f1c2b9e-1111-4c2a-9d3e-222233334444",
  "email": "juan.delacruz@dnsc.edu.ph",
  "name": "Juan Dela Cruz",
  "role": "student",
  "student_id": "2023-00123",
  "is_active": true
}
```

A sample change from `GET /account-changes`:

```json
{
  "id": 1,
  "account": {"user_id": "3f1c2b9e-1111-4c2a-9d3e-222233334444", "name": "Juan Dela Cruz", "email": "juan.delacruz@dnsc.edu.ph"},
  "changed_by": {"user_id": "8a7b6c5d-5555-4e6f-8a9b-666677778888", "name": "Maria Santos", "email": "maria.santos@dnsc.edu.ph"},
  "field": "student_id",
  "old_value": "2023-0123",
  "new_value": "2023-00123",
  "reason": "Typo at sign-up",
  "changed_at": "2026-12-08T09:15:00+00:00"
}
```

The search and the change log return `items`, `total`, `page`, and `page_size`, like the other lists.

Pages to build:
- **Account search** (librarians and admins): a search box and a list. Librarians see only students.
- **Fix student ID**: a form on an account with the new ID and a reason. Hide it for staff accounts.
- **Change role** (admins only): a role choice and a reason. Hide it on the admin's own account. Ask for confirmation before sending.
- **Change log** (admins only): a table of changes with who made them and why.
- If an account change answers `403` `Your own role changed. Please sign in again.`, load `GET /me` again and show the new menu.

| Method and path | Who | Does | Success |
|---|---|---|---|
| `POST /accounts/search` | Librarians and admins | Find accounts. Body: `q` (part of a name, email, or student ID; may be left out), `page` (default 1), `page_size` (1 to 100, default 20) | `200`, a page of accounts |
| `PUT /accounts/{user_id}/student-id` | Librarians and admins | Fix a student's ID. Body: `student_id`, `reason` | `200`, the account |
| `PUT /accounts/{user_id}/role` | Admins | Change a role. Body: `role` (`student`, `librarian`, `admin`), `reason` | `200`, the account |
| `GET /account-changes?page=&page_size=` | Admins | The change log, newest first | `200`, a page of changes |

- An account is `user_id`, `email`, `name`, `role`, `student_id`, `is_active`. Use `user_id` in the paths.
- A librarian's search finds only students. An admin's finds every account.
- To list all accounts, leave `q` out. There is no role filter in the API. To show only students (or only staff) on an admin page, load every page first with `page_size: 100`, keep going while fewer than `total` are loaded, and then filter by `role` in the frontend. Do not filter one page at a time: a page would show fewer rows than expected, and `total` also counts the other roles.
- `reason` is 3 to 200 characters. Ask staff for it in the form, for example "Typo at sign-up".
- A change is `id`, `account` and `changed_by` (each `user_id`, `name`, `email`), `field` (`role` or `student_id`), `old_value` (may be `null`), `new_value`, `reason`, and `changed_at`.
- `409` messages: `You cannot change your own role`, `The account already has this value`, `This student still has requested, ready, or borrowed books. Close them first.`, `Only a student account has a student ID`, `This student ID is already used by another account`. `404` `Account not found`.
- A new role works on that user's next request. Ask them to reload, so `GET /me` gives the new menu.
- A new librarian first signs in once as a student, so the app asks them for a student ID. An admin can then change their role.

## 6. Errors
Errors look like `{"detail": ...}`.

| Status | Meaning | What the frontend should do |
|---|---|---|
| `401` | No token, or it is wrong or expired | Ask the user to sign in again |
| `404` | The book, borrow record, or account does not exist, or is not yours to see | Show the `detail` message |
| `403` | Not a `@dnsc.edu.ph` email, account turned off, or role not allowed | Show the `detail` message. Do not retry. |
| `409` | A conflict, such as a borrow rule refusing a request, the student ID being already saved or used, no profile yet, or the email belonging to another profile | Show the `detail` message |
| `422` | Wrong input. `detail` is a **list** with `type`, `loc`, and `msg`. | Show a message beside the field. The list does not repeat what was sent. |
| `500` | Unexpected error. `detail` is `"Internal server error"`. | Show a general message |
| `429` | Too many requests: 120 a minute for each signed-in account | Show the `detail`. Wait the seconds in the `Retry-After` header. Do not retry in a loop. |
| `503` | A service the backend needs is unavailable | Let the user try again |

In all cases except `422`, `detail` is text. A network failure has no body.

## 7. What you can build now
- The sign-in page with the Google button, and sign out
- The API helper and error handling
- The student ID form
- A different layout or menu for each role
- The catalog for every role: search box, subject filter, "available only", pages, covers, and a book view
- The student's request button and the My Borrowings page, with cancel
- The staff catalog pages: list, add, edit, retire, and restore
- The staff borrowing pages: request list, mark ready, reject, hand over, find a student, walk-in, and return
- A separate menu for librarians and admins: admins get the account pages and a view-only catalog and request list
- The account pages: account search, fix student ID, change role, and the change log
- The student chatbot box, with the notice, the remaining count, a loading state, and the refusal messages
- The pickup deadline (`pickup_until`) and the overdue label (`is_overdue`) on records
- Other pages with sample data, using the plan below

## 8. Planned, not built yet
Shapes and paths are **not decided**. Do not hard-code them.

**Order for December 9** (please tell Joseph if your pages need a different order):
1. Done: 13, 14, and returns from 15 are live, see section 5.
2. Done: 12 and 18 (chatbot) are live.
3. Only if time remains: 16, 17, and voiding and extra history from 15.

| Phase | Feature | Pages it will need |
|---|---|---|
| 15 | More history, only if time remains | Void with a reason, history |
| 16 | Turning accounts on or off (admin) | The account list with an on/off switch |
| 17 | Dashboard | Daily numbers and reports |

### Borrow rules to design around
**Enforced now:**
- The chatbot allows 5 requests per student per day.
- At most 3 books per student, 1 copy of a title each, and 5 students per title. `Requested`, `Ready for pickup`, and `Borrowed` count.
- Pickup closes at the end of the second day after a book is marked ready. A borrow lasts 7 days.
- A student with an overdue book cannot request or borrow another until it is returned.
- A student can cancel a `Requested` or `Ready for pickup` record. Retiring a book rejects those.

**Planned:**
- Status path: `Requested`, `Ready for pickup`, `Borrowed`, `Returned`. Other endings: `Cancelled`, `Rejected`, `Expired`, `Voided`.
- No renewals and no fines.
- Use the word "borrow", not "loan" or "lend".

## 9. Open questions
- Frontend language and styling
- The real DNSC student ID format
- The Vercel address

## Change log
| Date | Change |
|---|---|
| 2026-12-04 | First version: sign-in, profiles and roles (phases 07 and 08) |
| 2026-12-04 | Added the catalog endpoints (phase 09) |
| 2026-12-04 | The catalog endpoints are live |
| 2026-12-04 | Added search and student reading (phase 10) |
| 2026-12-04 | Search is live |
| 2026-12-04 | 538 books are live; added how to show covers |
| 2026-12-04 | Added borrowing (phase 11), not live yet |
| 2026-12-04 | Borrowing is live |
| 2026-12-04 | Added a summary of what is new, a sample borrow record, and the order for December 9 |
| 2026-12-05 | Added the staff borrowing endpoints (phases 13 and 14), not live yet |
| 2026-12-05 | Staff borrowing is live |
| 2026-12-05 | Added returns (phase 15), not live yet |
| 2026-12-05 | Returns are live |
| 2026-12-05 | Added pickup expiry and overdue (phase 12), not live yet |
| 2026-12-05 | Pickup expiry and overdue are live |
| 2026-12-05 | Added the chatbot (phase 18), not live yet |
| 2026-12-05 | Added rate limits, not live yet |
| 2026-12-05 | The chatbot and rate limits are live |
| 2026-12-05 | Added a table of what is live and what is not built; fixed the roles table; added the chatbot and the `Expired` list to the endpoint tables; sign-up refusal checked |
| 2026-12-08 | Librarians and admins now have separate access; added account search, role changes, student ID fixes, and the change log, with sample JSON and the pages to build. Built and tested, not live yet |
| 2026-12-08 | The account endpoints and the separate librarian and admin access are live |
| 2026-12-08 | Added how to list all accounts and filter them by role in the frontend |
