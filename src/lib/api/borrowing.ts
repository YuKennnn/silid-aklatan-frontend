import type { BorrowPage, BorrowRecord } from "../types";
import { apiRequest, type ApiFetchOptions } from "./client";

export interface MyBorrowingsParams {
  active?: boolean;
  page?: number;
  page_size?: number;
}

export function requestBook(bookId: number, options?: ApiFetchOptions): Promise<BorrowRecord> {
  return apiRequest<BorrowRecord>("/borrow-requests", {
    ...options,
    method: "POST",
    body: { book_id: bookId },
  });
}

export function cancelBorrowRequest(
  recordId: number,
  options?: ApiFetchOptions,
): Promise<BorrowRecord> {
  return apiRequest<BorrowRecord>(`/borrow-requests/${recordId}/cancel`, {
    ...options,
    method: "POST",
  });
}

export function getMyBorrowings(
  params: MyBorrowingsParams = {},
  options?: ApiFetchOptions,
): Promise<BorrowPage> {
  const search = new URLSearchParams();
  if (params.active) {
    search.set("active", "true");
  }
  if (params.page && params.page > 1) {
    search.set("page", String(params.page));
  }
  if (params.page_size) {
    search.set("page_size", String(params.page_size));
  }
  const qs = search.toString();
  return apiRequest<BorrowPage>(`/me/borrowings${qs ? `?${qs}` : ""}`, options);
}
