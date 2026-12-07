import type {
  StaffBorrowListParams,
  StaffBorrowPage,
  StaffBorrowRecord,
  StudentFound,
  WalkInResult,
} from "../types";
import { apiRequest, apiRequestWithMeta, type ApiFetchOptions } from "./client";

export function listStaffBorrowRequests(
  params: StaffBorrowListParams,
  options?: ApiFetchOptions,
): Promise<StaffBorrowPage> {
  const search = new URLSearchParams();
  search.set("status", params.status);
  if (params.page && params.page > 1) {
    search.set("page", String(params.page));
  }
  if (params.page_size) {
    search.set("page_size", String(params.page_size));
  }
  return apiRequest<StaffBorrowPage>(`/borrow-requests?${search.toString()}`, options);
}

export function markBorrowReady(
  recordId: number,
  options?: ApiFetchOptions,
): Promise<StaffBorrowRecord> {
  return apiRequest<StaffBorrowRecord>(`/borrow-requests/${recordId}/ready`, {
    ...options,
    method: "POST",
  });
}

export function rejectBorrowRequest(
  recordId: number,
  reason: string,
  options?: ApiFetchOptions,
): Promise<StaffBorrowRecord> {
  return apiRequest<StaffBorrowRecord>(`/borrow-requests/${recordId}/reject`, {
    ...options,
    method: "POST",
    body: { reason },
  });
}

export function handoverBorrowRequest(
  recordId: number,
  dueDate?: string,
  options?: ApiFetchOptions,
): Promise<StaffBorrowRecord> {
  const trimmed = dueDate?.trim();
  return apiRequest<StaffBorrowRecord>(`/borrow-requests/${recordId}/handover`, {
    ...options,
    method: "POST",
    ...(trimmed ? { body: { due_date: trimmed } } : {}),
  });
}

export function returnBorrowRecord(
  recordId: number,
  options?: ApiFetchOptions,
): Promise<StaffBorrowRecord> {
  return apiRequest<StaffBorrowRecord>(`/borrow-requests/${recordId}/return`, {
    ...options,
    method: "POST",
  });
}

/** POST body lookup so student_id never appears in browser URLs or server access logs. */
export function findStudentById(
  studentId: string,
  options?: ApiFetchOptions,
): Promise<StudentFound> {
  return apiRequest<StudentFound>("/students/find", {
    ...options,
    method: "POST",
    body: { student_id: studentId.trim() },
  });
}

export interface WalkInInput {
  student_id: string;
  book_id: number;
  due_date?: string;
}

export async function createWalkInBorrow(
  input: WalkInInput,
  options?: ApiFetchOptions,
): Promise<WalkInResult> {
  const payload: Record<string, unknown> = {
    student_id: input.student_id.trim(),
    book_id: input.book_id,
  };
  const trimmedDue = input.due_date?.trim();
  if (trimmedDue) {
    payload.due_date = trimmedDue;
  }

  const response = await apiRequestWithMeta<StaffBorrowRecord>("/walk-ins", {
    ...options,
    method: "POST",
    body: payload,
  });

  return {
    record: response.data,
    promotedExistingRequest: response.status === 200,
  };
}
