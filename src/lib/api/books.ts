import type { Book, BookCreateInput, BookPage, BookSearchParams, BookUpdateInput } from "../types";
import { cleanText } from "../validation";
import { apiRequest, type ApiFetchOptions } from "./client";

/** Build query string for GET /books, omitting empty q and empty subject (empty subject causes 422). */
export function buildBookSearchQuery(params: BookSearchParams): string {
  const search = new URLSearchParams();
  const q = params.q ? cleanText(params.q) : "";
  if (q) {
    search.set("q", q);
  }
  if (params.subject) {
    search.set("subject", params.subject);
  }
  if (params.available_only) {
    search.set("available_only", "true");
  }
  if (params.page && params.page > 1) {
    search.set("page", String(params.page));
  }
  if (params.page_size) {
    search.set("page_size", String(params.page_size));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function searchBooks(
  params: BookSearchParams = {},
  options?: ApiFetchOptions,
): Promise<BookPage> {
  return apiRequest<BookPage>(`/books${buildBookSearchQuery(params)}`, options);
}

export function getBook(bookId: number, options?: ApiFetchOptions): Promise<Book> {
  return apiRequest<Book>(`/books/${bookId}`, options);
}

export function createBook(body: BookCreateInput, options?: ApiFetchOptions): Promise<Book> {
  return apiRequest<Book>("/books", {
    ...options,
    method: "POST",
    body,
  });
}

export function updateBook(
  bookId: number,
  body: BookUpdateInput,
  options?: ApiFetchOptions,
): Promise<Book> {
  return apiRequest<Book>(`/books/${bookId}`, {
    ...options,
    method: "PATCH",
    body,
  });
}

export function retireBook(bookId: number, options?: ApiFetchOptions): Promise<Book> {
  return apiRequest<Book>(`/books/${bookId}/retire`, {
    ...options,
    method: "POST",
  });
}

export function restoreBook(bookId: number, options?: ApiFetchOptions): Promise<Book> {
  return apiRequest<Book>(`/books/${bookId}/restore`, {
    ...options,
    method: "POST",
  });
}
