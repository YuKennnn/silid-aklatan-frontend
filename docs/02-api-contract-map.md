# Backend Connection and Error Guide

> Lists every live backend address used by the Silid Aklatan frontend, verified directly against the backend code in `silid-aklatan-backend` (December 6, 2026).
> Refers to [01-frontend-architecture.md](./01-frontend-architecture.md) for safety rules and [00-decisions.md](./00-decisions.md) for project decisions.

## General Connection Rules

- **Backend Server Address:** `https://silid-aklatan-backend.onrender.com` (set through `NEXT_PUBLIC_API_URL`).
- **Sign-In Proof:** Every protected request sends `Authorization: Bearer <access_token>` in the request header. No cookies are sent to the backend.
- **Server Wake-Up Time:** Because the backend uses Render's free plan, it goes to sleep after 15 minutes without visitors and takes about one minute to wake up. The website allows up to 70 seconds and displays a calm waiting notice after 4 seconds.
- **Strict Input Checking:** Only the expected fields may be sent when creating or updating records. Empty or unknown fields are rejected by the server.
- **Philippine Time (`Asia/Manila`, `UTC+8`):** Due dates, pickup deadlines, and daily chatbot counts follow Philippine calendar dates.

## Live Backend Endpoints Used by the Frontend

| Method and Path | Who May Use It | Helper Function (`src/lib/api/`) | Important Rules |
| :--- | :--- | :--- | :--- |
| `GET /health` | Public | `health.ts#getServerHealth` | Returns `{"status": "ok"}` (also used on-demand in `/account`) |
| `GET /health/db` | Public | `health.ts#getDatabaseHealth` | Returns `{"status": "ok"}` or `503` when database is unreachable (checked on-demand in `/account`) |
| `GET /auth/me` | Active DNSC user | `me.ts#getAuthMe` | Basic sign-in check (`user_id`, `email`) |
| `GET /me` | Active DNSC user | `me.ts#getMyProfile` | Creates a `student` profile on first login and returns official role (`BR-01`, `BR-02`) |
| `PUT /me/student-id` | Student | `me.ts#saveStudentId` | Saves Student ID once only; 4 to 20 digits and dashes [OPEN: D-10] (`BR-05`) |
| `GET /books` | Any signed-in user | `books.ts#searchBooks` | Filters by `q` (up to 300 characters), `subject` (left out when viewing all), `available_only`, `page`, and `page_size` (up to 100). Students never see retired books. |
| `GET /books/{id}` | Any signed-in user | `books.ts#getBook` | Returns one book; retired books return `404` for students |
| `POST /books` | Librarian | `books.ts#createBook` | Adds a new book with 5 copies (`title`, `author`, `subject`); duplicate title and author return `409` |
| `PATCH /books/{id}` | Librarian | `books.ts#updateBook` | Updates only the changed fields; sending an empty update returns `422` |
| `POST /books/{id}/retire` | Librarian | `books.ts#retireBook` | Hides the book from students and rejects waiting requests with reason `"Book retired"` (`BR-05`) |
| `POST /books/{id}/restore` | Librarian | `books.ts#restoreBook` | Brings a retired book back to the active catalog |
| `POST /borrow-requests` | Student (with Student ID) | `borrowing.ts#requestBook` | Requests 1 book; checks 3-book limit, 1 copy per title, available copies, and no overdue books |
| `POST /borrow-requests/{id}/cancel` | Student (record owner) | `borrowing.ts#cancelBorrowRequest` | Cancels a `Requested` or `Ready for pickup` record; safe to repeat |
| `GET /me/borrowings` | Student | `borrowing.ts#getMyBorrowings` | Lists active holdings (`active=true`) or full history, newest first, with `pickup_until` and `is_overdue` |
| `GET /borrow-requests` | Librarian, Admin | `staff.ts#listStaffBorrowRequests` | Lists records for one status: `Requested`, `Ready for pickup`, `Borrowed`, `Returned`, or `Expired` (read-only for admins) |
| `POST /borrow-requests/{id}/ready` | Librarian | `staff.ts#markBorrowReady` | Marks a `Requested` book as `Ready for pickup` with a 2-day pickup window |
| `POST /borrow-requests/{id}/reject` | Librarian | `staff.ts#rejectBorrowRequest` | Rejects a waiting request with a required reason (1 to 300 characters) |
| `POST /borrow-requests/{id}/handover` | Librarian | `staff.ts#handoverBorrowRequest` | Releases a waiting book to the student with an optional due date (today up to 30 days ahead; default 7 days) |
| `POST /borrow-requests/{id}/return` | Librarian | `staff.ts#returnBorrowRecord` | Marks a `Borrowed` book as `Returned` and frees the copy; cannot be undone (`BR-05`) |
| `POST /students/find` | Librarian | `staff.ts#findStudentById` | Looks up one student by Student ID in the request body (`BR-04`) and lists books currently held |
| `POST /walk-ins` | Librarian | `staff.ts#createWalkInBorrow` | Issues a book at the counter; returns `201` for a new record or `200` if a waiting request was handed over |
| `POST /accounts/search` | Librarian, Admin | `accounts.ts#searchAccounts` | Searches accounts by name, email, or Student ID in request body (`BR-04`); librarians see students only, admins see all accounts |
| `PUT /accounts/{user_id}/student-id` | Librarian, Admin | `accounts.ts#fixAccountStudentId` | Corrects a student's ID with a required audit reason (3 to 200 characters) |
| `PUT /accounts/{user_id}/role` | Admin | `accounts.ts#changeAccountRole` | Changes another account's role (`student`, `librarian`, `admin`) with a required reason (3 to 200 characters); requires confirmation |
| `GET /account-changes` | Admin | `accounts.ts#listAccountChanges` | Lists every role change and Student ID fix newest first (`profile_changes` audit log) |
| `POST /chat/recommendations` | Student | `chat.ts#getBookRecommendations` | Recommends up to 3 real catalog books from a prompt (1 to 300 characters); 5/day per student, 3/minute, 50/day school-wide (`BR-09`, `BR-10`) |

## How the Website Handles Server Errors

| Code | What Happened | What the Website Shows |
| :--- | :--- | :--- |
| `401` | Session is missing or expired | Refreshes the session once automatically; if still unauthorized, signs the user out cleanly and returns to sign-in. |
| `403` | Non-`@dnsc.edu.ph` account, inactive account, or wrong role | Shows the exact server message and stops without retrying (`BR-08`). |
| `404` | Book, borrow record, or Student ID was not found | Shows the exact server message clearly on the page. |
| `409` | A library rule blocked the action (for example, 3-book limit, overdue book, or another librarian acted first) | Shows the exact server message and refreshes the screen so the data stays up to date. |
| `422` | One or more input fields did not match the allowed format | Shows a plain error message next to the matching input field. |
| `429` | Account or chatbot rate limit reached | Shows the message and wait time from the `Retry-After` header without retrying automatically (`BR-07`). |
| `500` | Unexpected server error | Shows a calm general message and lets the user try again manually. |
| `503` | Connected service (such as the AI assistant or sign-in check) is temporarily down or full for the day | Shows the message and offers a retry button or a link to Catalog Search. |

## Fixed Catalog Values Checked Against the Backend

- **17 Academic Subjects:** `Computing and Information Technology`, `Education and Teaching`, `English and Literature`, `Mathematics`, `General Science`, `Technology and Livelihood Education`, `Physical Education and Sports`, `Communication`, `Marine Biology and Fisheries`, `Agriculture and Forestry`, `Food Technology`, `Public Administration`, `Criminology`, `Disaster Management`, `Entrepreneurship and Business`, `Social Work`, `Tourism and Hospitality`.
- **8 Borrow Record Statuses:** `Requested`, `Ready for pickup`, `Borrowed`, `Returned`, `Cancelled`, `Rejected`, `Expired`, `Voided`.
- **Library Limits:** Up to 3 active books per student, 5 copies per title, 7-day standard borrow period (custom 0 to 30 days), 2-day pickup window, 5 chatbot requests per student per day, 3 chatbot messages per minute, 120 total requests per minute per signed-in account, and 300-character text limit.
