import { describe, expect, it, vi } from "vitest";
import { apiRequest, apiRequestWithMeta } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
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
});
