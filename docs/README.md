# Silid Aklatan Frontend — Documentation Guide

> Clear and organized documentation for the **Silid Aklatan** web application (Davao del Norte State College Learning Resource Center).
> This folder covers the website pages, design decisions, connection to the backend server, and full development record. Server setup and database internals stay in `silid-aklatan-backend/README.md` and `frontend-guide.md`.

## Recommended Reading Order

1. [00-decisions.md](./00-decisions.md) — Agreed project choices on tools, design, sign-in, scope, and workflow.
2. [01-frontend-architecture.md](./01-frontend-architecture.md) — Website pages, user roles, folder layout, visual style, and safety rules.
3. [02-api-contract-map.md](./02-api-contract-map.md) — List of live backend connections, allowed inputs, and error messages.
4. [logs/progress-log.md](./logs/progress-log.md) — Step-by-step record of every prompt, milestone, phase, Git workflow command, test output, and screenshot.

## List of Documents

| No. | File | What This File Covers | Status |
| :--- | :--- | :--- | :---: |
| 00 | [00-decisions.md](./00-decisions.md) | Agreed choices (`D-01`–`D-08`) and items waiting on team setup (`D-09`–`D-10`) | Active |
| 01 | [01-frontend-architecture.md](./01-frontend-architecture.md) | Website pages, user permissions, folder organization, colors, and safety rules (`BR-01`–`BR-12`) | Active |
| 02 | [02-api-contract-map.md](./02-api-contract-map.md) | Live backend endpoints, allowed values, and error handling | Active |
| — | [logs/progress-log.md](./logs/progress-log.md) | Full record of prompts, phases, screenshots, Git steps, and test results | Active |
| — | [exports/Silid-Aklatan-Frontend-Documentation.docx](./exports/Silid-Aklatan-Frontend-Documentation.docx) | Printable A4 Word report (Arial 11, 1-inch margins) with embedded screenshots | Active |
| — | [../frontend-guide.md](../frontend-guide.md) | Backend reference guide written by my classmate (Backend Developer) | Reference |

## Project Terms Used Across All Files

| Term | Plain Meaning |
| :--- | :--- |
| **Borrow** | Official word used for requesting, holding, or checking out a book. The words "loan" and "lend" are not used anywhere in the system (`D-03`). |
| **Borrow Record** | A single record linking one student and one book. Records are never permanently deleted. |
| **Active Holding** | A borrow record with status `Requested`, `Ready for pickup`, or `Borrowed`. It counts toward the student's 3-book limit and takes 1 of the book's 5 copies. |
| **Waiting Request** | A borrow record with status `Requested` or `Ready for pickup`. The book is still in the library and can still be cancelled by the student or rejected by staff. |
| **Profile** | The user's library record on the backend server. It is created automatically on first sign-in and stores the user's official role and Student ID. |
| **Library Staff** | Users whose official role is `librarian` or `admin`. Both can manage books and handle borrowing and returns at the desk. |
| **Retired Book** | A book marked as inactive (`is_retired: true`). Students cannot see or borrow it, while staff can still view and restore it later. |
| **Philippine Time (`Asia/Manila`)** | Local college time (`UTC+8`) used for due dates, pickup deadlines, and daily chatbot resets. |
