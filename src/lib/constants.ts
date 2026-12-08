/** Exact backend constants verified against silid-aklatan-backend/app/models and schemas. */

export const SUBJECTS = [
  "Computing and Information Technology",
  "Education and Teaching",
  "English and Literature",
  "Mathematics",
  "General Science",
  "Technology and Livelihood Education",
  "Physical Education and Sports",
  "Communication",
  "Marine Biology and Fisheries",
  "Agriculture and Forestry",
  "Food Technology",
  "Public Administration",
  "Criminology",
  "Disaster Management",
  "Entrepreneurship and Business",
  "Social Work",
  "Tourism and Hospitality",
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const BORROW_STATUSES = [
  "Requested",
  "Ready for pickup",
  "Borrowed",
  "Returned",
  "Cancelled",
  "Rejected",
  "Expired",
  "Voided",
] as const;

export type BorrowStatus = (typeof BORROW_STATUSES)[number];

export const STAFF_QUEUE_STATUSES = [
  "Requested",
  "Ready for pickup",
  "Borrowed",
  "Returned",
  "Expired",
] as const;

export type StaffQueueStatus = (typeof STAFF_QUEUE_STATUSES)[number];

export const HOLDING_STATUSES: ReadonlySet<BorrowStatus> = new Set([
  "Requested",
  "Ready for pickup",
  "Borrowed",
]);

export const WAITING_STATUSES: ReadonlySet<BorrowStatus> = new Set([
  "Requested",
  "Ready for pickup",
]);

export const USER_ROLES = ["student", "librarian", "admin"] as const;

export const MAX_HELD_BOOKS = 3;
export const COPIES_PER_BOOK = 5;
export const DEFAULT_BORROW_DAYS = 7;
export const MAX_DUE_DAYS = 30;
export const PICKUP_WINDOW_DAYS = 2;
export const MAX_TEXT_LENGTH = 300;
export const MIN_CHANGE_REASON_LENGTH = 3;
export const MAX_CHANGE_REASON_LENGTH = 200;
export const CHAT_DAILY_LIMIT = 5;
export const CHAT_PER_MINUTE_LIMIT = 3;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const ALLOWED_EMAIL_DOMAIN = "dnsc.edu.ph";
export const PHILIPPINE_TIMEZONE = "Asia/Manila";

export const OPEN_LIBRARY_BASE_URL = "https://openlibrary.org";
export function openLibraryCoverUrl(coverId: number): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false`;
}
