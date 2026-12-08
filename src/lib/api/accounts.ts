import { MAX_PAGE_SIZE } from "../constants";
import type {
  AccountOut,
  AccountPage,
  AccountSearchParams,
  ChangePage,
  UserRole,
} from "../types";
import { cleanText, normalizeStudentId } from "../validation";
import { apiRequest, type ApiFetchOptions } from "./client";

/**
 * POST /accounts/search so student IDs and emails never appear in browser URLs or access logs.
 * Omits blank `q` so the backend returns all accounts visible to the caller's role.
 */
export function searchAccounts(
  params: AccountSearchParams = {},
  options?: ApiFetchOptions,
): Promise<AccountPage> {
  const body: Record<string, unknown> = {};
  const cleanedQ = params.q ? cleanText(params.q) : "";
  if (cleanedQ) {
    body.q = cleanedQ;
  }
  if (params.page && params.page > 1) {
    body.page = params.page;
  }
  if (params.page_size) {
    body.page_size = params.page_size;
  }
  return apiRequest<AccountPage>("/accounts/search", {
    ...options,
    method: "POST",
    body,
  });
}

/**
 * Loads every page with page_size=100 until total is reached so admin role filters
 * always compute accurate totals and never filter a single partial page.
 */
export async function searchAllAccounts(
  q?: string,
  options?: ApiFetchOptions,
): Promise<AccountOut[]> {
  const collected: AccountOut[] = [];
  let page = 1;
  let total = Infinity;

  while (collected.length < total) {
    const res = await searchAccounts({ q, page, page_size: MAX_PAGE_SIZE }, options);
    total = res.total;
    collected.push(...res.items);
    if (res.items.length === 0 || res.items.length < MAX_PAGE_SIZE) {
      break;
    }
    page += 1;
  }

  return collected;
}

/** Correct a student's ID with an audit reason (librarians and admins). */
export function fixAccountStudentId(
  userId: string,
  studentId: string,
  reason: string,
  options?: ApiFetchOptions,
): Promise<AccountOut> {
  return apiRequest<AccountOut>(`/accounts/${encodeURIComponent(userId)}/student-id`, {
    ...options,
    method: "PUT",
    body: {
      student_id: normalizeStudentId(studentId),
      reason: cleanText(reason),
    },
  });
}

/** Change another account's role with an audit reason (admins only). */
export function changeAccountRole(
  userId: string,
  role: UserRole,
  reason: string,
  options?: ApiFetchOptions,
): Promise<AccountOut> {
  return apiRequest<AccountOut>(`/accounts/${encodeURIComponent(userId)}/role`, {
    ...options,
    method: "PUT",
    body: {
      role,
      reason: cleanText(reason),
    },
  });
}

/** Read account change log newest first (admins only). */
export function listAccountChanges(
  params: { page?: number; page_size?: number } = {},
  options?: ApiFetchOptions,
): Promise<ChangePage> {
  const search = new URLSearchParams();
  if (params.page && params.page > 1) {
    search.set("page", String(params.page));
  }
  if (params.page_size) {
    search.set("page_size", String(params.page_size));
  }
  const qs = search.toString();
  return apiRequest<ChangePage>(`/account-changes${qs ? `?${qs}` : ""}`, options);
}
