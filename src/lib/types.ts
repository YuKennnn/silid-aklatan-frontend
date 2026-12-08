import type { BorrowStatus, StaffQueueStatus, Subject } from "./constants";

export type UserRole = "student" | "librarian" | "admin";

export interface AuthenticatedUser {
  user_id: string;
  email: string;
}

export interface Profile {
  user_id: string;
  email: string;
  name: string | null;
  role: UserRole;
  student_id: string | null;
  needs_student_id: boolean;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  subject: Subject | string;
  copies_total: number;
  copies_available: number;
  is_retired: boolean;
  ol_work_key: string | null;
  cover_id: number | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export type BookPage = PaginatedResponse<Book>;

export interface BookCreateInput {
  title: string;
  author: string;
  subject: Subject;
}

export interface BookUpdateInput {
  title?: string;
  author?: string;
  subject?: Subject;
}

export interface BorrowedBook {
  id: number;
  title: string;
  author: string;
  cover_id: number | null;
}

export interface BorrowRecord {
  id: number;
  status: BorrowStatus;
  created_at: string;
  requested_at: string | null;
  ready_at: string | null;
  borrowed_at: string | null;
  due_at: string | null;
  returned_at: string | null;
  reason: string | null;
  pickup_until: string | null;
  is_overdue: boolean;
  book: BorrowedBook;
}

export type BorrowPage = PaginatedResponse<BorrowRecord>;

export interface StudentBrief {
  name: string | null;
  student_id: string | null;
}

export interface StaffBorrowRecord extends BorrowRecord {
  student: StudentBrief;
}

export type StaffBorrowPage = PaginatedResponse<StaffBorrowRecord>;

export interface StudentFound extends StudentBrief {
  is_active: boolean;
  records: BorrowRecord[];
}

export interface WalkInResult {
  record: StaffBorrowRecord;
  /** True when status was 200 (an existing waiting request was handed over); false when 201 (new record). */
  promotedExistingRequest: boolean;
}

export interface BookSearchParams {
  q?: string;
  subject?: Subject | "";
  available_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface StaffBorrowListParams {
  status: StaffQueueStatus;
  page?: number;
  page_size?: number;
}

export interface ChatRecommendation {
  book: Book;
  reason: string;
}

export interface ChatResponse {
  recommendations: ChatRecommendation[];
  message: string | null;
  remaining_today: number;
}

export interface ValidationIssue {
  type: string;
  loc: Array<string | number>;
  msg: string;
}

export interface AccountOut {
  user_id: string;
  email: string;
  name: string | null;
  role: UserRole;
  student_id: string | null;
  is_active: boolean;
}

export type AccountPage = PaginatedResponse<AccountOut>;

export interface AccountSearchParams {
  q?: string;
  page?: number;
  page_size?: number;
}

export type ChangedField = "role" | "student_id";

export interface ChangePerson {
  user_id: string;
  name: string | null;
  email: string;
}

export interface ProfileChangeRecord {
  id: number;
  account: ChangePerson;
  changed_by: ChangePerson;
  field: ChangedField;
  old_value: string | null;
  new_value: string;
  reason: string;
  changed_at: string;
}

export type ChangePage = PaginatedResponse<ProfileChangeRecord>;
