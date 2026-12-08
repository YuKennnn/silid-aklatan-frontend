import { describe, expect, it, vi } from "vitest";
import {
  apiRequest,
  apiRequestWithMeta,
  subscribeAuthEvents,
  type AuthLifecycleEvent,
} from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import {
  changeAccountRole,
  fixAccountStudentId,
  listAccountChanges,
  searchAccounts,
  searchAllAccounts,
} from "@/lib/api/accounts";
import { buildBookSearchQuery } from "@/lib/api/books";
import { createWalkInBorrow } from "@/lib/api/staff";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

describe("apiRequest & error normalization", () => {
  it("attaches Bearer token and omits cookies", async () => {
    const mockFetch = vi.fn(async () => jsonResponse({ status: "ok" }, 200));

    const data = await apiRequest<{ status: string }>("/me", {
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "test-jwt-token",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(data).toEqual({ status: "ok" });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.example.test/me");
    expect(init.credentials).toBe("omit");
    expect((init.headers as Headers).get("Authorization")).toBe("Bearer test-jwt-token");
  });

  it("parses FastAPI 422 validation arrays into fieldErrors", async () => {
    const mockFetch = vi.fn(async () =>
      jsonResponse(
        {
          detail: [
            { type: "string_pattern_mismatch", loc: ["body", "student_id"], msg: "String should match pattern" },
            { type: "missing", loc: ["body", "title"], msg: "Field required" },
          ],
        },
        422,
      ),
    );

    await expect(
      apiRequest("/me/student-id", {
        method: "PUT",
        body: { student_id: "bad" },
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "tok",
        fetchImpl: mockFetch as unknown as typeof fetch,
      }),
    ).rejects.toSatisfy((error: unknown) => {
      expect(error).toBeInstanceOf(ApiError);
      const apiErr = error as ApiError;
      expect(apiErr.status).toBe(422);
      expect(apiErr.fieldErrors.student_id).toBe("String should match pattern");
      expect(apiErr.fieldErrors.title).toBe("Field required");
      return true;
    });
  });

  it("reads Retry-After header on 429 rate limits", async () => {
    const mockFetch = vi.fn(async () =>
      jsonResponse(
        { detail: "Too many chatbot messages. Please wait a moment." },
        429,
        { "Retry-After": "42" },
      ),
    );

    await expect(
      apiRequest("/chat/recommendations", {
        method: "POST",
        body: { message: "fish" },
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "tok",
        fetchImpl: mockFetch as unknown as typeof fetch,
      }),
    ).rejects.toSatisfy((error: unknown) => {
      const apiErr = error as ApiError;
      expect(apiErr.status).toBe(429);
      expect(apiErr.retryAfterSeconds).toBe(42);
      expect(apiErr.detail).toContain("Too many chatbot messages");
      return true;
    });
  });

  it("handles 409 conflict string detail verbatim", async () => {
    const mockFetch = vi.fn(async () =>
      jsonResponse({ detail: "Return your overdue book first" }, 409),
    );

    await expect(
      apiRequest("/borrow-requests", {
        method: "POST",
        body: { book_id: 10 },
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "tok",
        fetchImpl: mockFetch as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({
      status: 409,
      detail: "Return your overdue book first",
    });
  });

  it("handles network errors gracefully without JSON body", async () => {
    const mockFetch = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(
      apiRequest("/books", {
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "tok",
        fetchImpl: mockFetch as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({
      status: 0,
      isNetworkError: true,
    });
  });

  it("distinguishes 201 new walk-in vs 200 promoted waiting request", async () => {
    const sampleRecord = {
      id: 7,
      status: "Borrowed",
      created_at: "2026-12-06T01:00:00Z",
      requested_at: null,
      ready_at: null,
      borrowed_at: "2026-12-06T01:00:00Z",
      due_at: "2026-12-13T15:59:59Z",
      returned_at: null,
      reason: null,
      pickup_until: null,
      is_overdue: false,
      book: { id: 1, title: "Clean Code", author: "Robert C. Martin", cover_id: null },
      student: { name: "Sample", student_id: "2023-00123" },
    };

    const promoted = await createWalkInBorrow(
      { student_id: "2023-00123", book_id: 1 },
      {
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "tok",
        fetchImpl: vi.fn(async () => jsonResponse(sampleRecord, 200)) as unknown as typeof fetch,
      },
    );
    expect(promoted.promotedExistingRequest).toBe(true);

    const created = await createWalkInBorrow(
      { student_id: "2023-00123", book_id: 1 },
      {
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "tok",
        fetchImpl: vi.fn(async () => jsonResponse(sampleRecord, 201)) as unknown as typeof fetch,
      },
    );
    expect(created.promotedExistingRequest).toBe(false);
  });

  it("omits empty subject and blank q in GET /books query string", () => {
    expect(buildBookSearchQuery({ q: "   ", subject: "", available_only: false, page: 1 })).toBe("");
    expect(
      buildBookSearchQuery({
        q: "  marine   biology ",
        subject: "Marine Biology and Fisheries",
        available_only: true,
        page: 2,
      }),
    ).toBe("?q=marine+biology&subject=Marine+Biology+and+Fisheries&available_only=true&page=2");
  });

  it("exposes status metadata cleanly", async () => {
    const res = await apiRequestWithMeta<{ ok: boolean }>("/health", {
      skipAuth: true,
      baseUrl: "https://api.example.test",
      fetchImpl: vi.fn(async () => jsonResponse({ ok: true }, 200)) as unknown as typeof fetch,
    });
    expect(res.status).toBe(200);
    expect(res.data.ok).toBe(true);
  });

  it("refreshes access token once on 401 and retries successfully without signing out", async () => {
    const events: AuthLifecycleEvent[] = [];
    const unsubscribe = subscribeAuthEvents((event) => events.push(event));

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: "Invalid or expired token" }, 401))
      .mockResolvedValueOnce(jsonResponse({ status: "recovered" }, 200));

    try {
      const data = await apiRequest<{ status: string }>("/books", {
        baseUrl: "https://api.example.test",
        getAccessToken: async () => "stale-token",
        refreshAccessToken: async () => "fresh-token",
        fetchImpl: mockFetch as unknown as typeof fetch,
      });

      expect(data).toEqual({ status: "recovered" });
      expect(mockFetch).toHaveBeenCalledTimes(2);
      const [, secondInit] = mockFetch.mock.calls[1] as unknown as [string, RequestInit];
      expect((secondInit.headers as Headers).get("Authorization")).toBe("Bearer fresh-token");
      expect(events).toEqual([]);
    } finally {
      unsubscribe();
    }
  });

  it("emits unauthorized auth event once when 401 refresh fails", async () => {
    const events: AuthLifecycleEvent[] = [];
    const unsubscribe = subscribeAuthEvents((event) => events.push(event));

    const mockFetch = vi.fn(async () => jsonResponse({ detail: "Invalid or expired token" }, 401));

    try {
      await expect(
        apiRequest("/books", {
          baseUrl: "https://api.example.test",
          getAccessToken: async () => "stale-token",
          refreshAccessToken: async () => null,
          fetchImpl: mockFetch as unknown as typeof fetch,
        }),
      ).rejects.toMatchObject({ status: 401 });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(events).toEqual([{ type: "unauthorized", detail: "Invalid or expired token" }]);
    } finally {
      unsubscribe();
    }
  });

  it("emits deactivated auth event on 403 inactive account without retrying", async () => {
    const events: AuthLifecycleEvent[] = [];
    const unsubscribe = subscribeAuthEvents((event) => events.push(event));

    const mockFetch = vi.fn(async () =>
      jsonResponse({ detail: "This account is not active" }, 403),
    );

    try {
      await expect(
        apiRequest("/books", {
          baseUrl: "https://api.example.test",
          getAccessToken: async () => "valid-token",
          refreshAccessToken: async () => "should-not-run",
          fetchImpl: mockFetch as unknown as typeof fetch,
        }),
      ).rejects.toMatchObject({ status: 403, detail: "This account is not active" });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(events).toEqual([{ type: "deactivated", detail: "This account is not active" }]);
    } finally {
      unsubscribe();
    }
  });

  it("emits role_changed auth event on 403 caller role change without retrying", async () => {
    const events: AuthLifecycleEvent[] = [];
    const unsubscribe = subscribeAuthEvents((event) => events.push(event));

    const mockFetch = vi.fn(async () =>
      jsonResponse({ detail: "Your own role changed. Please sign in again." }, 403),
    );

    try {
      await expect(
        changeAccountRole("user-2", "librarian", "Assigned desk staff", {
          baseUrl: "https://api.example.test",
          getAccessToken: async () => "valid-token",
          fetchImpl: mockFetch as unknown as typeof fetch,
        }),
      ).rejects.toMatchObject({ status: 403 });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(events).toEqual([
        { type: "role_changed", detail: "Your own role changed. Please sign in again." },
      ]);
    } finally {
      unsubscribe();
    }
  });

  it("sends account search in POST body omitting blank q and loads all pages for role filtering", async () => {
    const firstPageItems = Array.from({ length: 100 }, (_, i) => ({
      user_id: `u-${i}`,
      email: `user${i}@dnsc.edu.ph`,
      name: `User ${i}`,
      role: i === 0 ? "admin" : "student",
      student_id: i === 0 ? null : `2023-${String(i).padStart(5, "0")}`,
      is_active: true,
    }));
    const secondPageItems = [
      {
        user_id: "u-100",
        email: "lib@dnsc.edu.ph",
        name: "Librarian One",
        role: "librarian",
        student_id: null,
        is_active: true,
      },
    ];

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ items: firstPageItems, total: 101, page: 1, page_size: 100 }, 200),
      )
      .mockResolvedValueOnce(
        jsonResponse({ items: secondPageItems, total: 101, page: 2, page_size: 100 }, 200),
      );

    const all = await searchAllAccounts("   ", {
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "tok",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(all).toHaveLength(101);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const [firstUrl, firstInit] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(firstUrl).toBe("https://api.example.test/accounts/search");
    expect(firstInit.method).toBe("POST");
    expect(JSON.parse(String(firstInit.body))).toEqual({ page_size: 100 });
  });

  it("calls student-id fix, account search, and change log with clean payloads", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ items: [], total: 0, page: 1, page_size: 20 }, 200))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            user_id: "u-1",
            email: "s@dnsc.edu.ph",
            name: "Student",
            role: "student",
            student_id: "2023-00123",
            is_active: true,
          },
          200,
        ),
      )
      .mockResolvedValueOnce(jsonResponse({ items: [], total: 0, page: 2, page_size: 20 }, 200));

    const opts = {
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "tok",
      fetchImpl: mockFetch as unknown as typeof fetch,
    };

    await searchAccounts({ q: "  2023-00123  " }, opts);
    await fixAccountStudentId("u-1", " 2023-00123 ", "  Typo   at sign-up ", opts);
    await listAccountChanges({ page: 2, page_size: 20 }, opts);

    expect(JSON.parse(String((mockFetch.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({
      q: "2023-00123",
    });
    expect(JSON.parse(String((mockFetch.mock.calls[1] as unknown as [string, RequestInit])[1].body))).toEqual({
      student_id: "2023-00123",
      reason: "Typo at sign-up",
    });
    expect((mockFetch.mock.calls[2] as unknown as [string, RequestInit])[0]).toBe(
      "https://api.example.test/account-changes?page=2&page_size=20",
    );
  });
});
