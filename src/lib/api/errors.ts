import type { ValidationIssue } from "../types";

export interface ApiErrorInit {
  status: number;
  detail: string;
  fieldErrors?: Record<string, string>;
  retryAfterSeconds?: number | null;
  isNetworkError?: boolean;
  isTimeout?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly fieldErrors: Record<string, string>;
  readonly retryAfterSeconds: number | null;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(init: ApiErrorInit) {
    super(init.detail);
    this.name = "ApiError";
    this.status = init.status;
    this.detail = init.detail;
    this.fieldErrors = init.fieldErrors ?? {};
    this.retryAfterSeconds = init.retryAfterSeconds ?? null;
    this.isNetworkError = init.isNetworkError ?? false;
    this.isTimeout = init.isTimeout ?? false;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function parseRetryAfterHeader(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const parsed = Number.parseInt(headerValue.trim(), 10);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return null;
}

function isValidationIssue(value: unknown): value is ValidationIssue {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ValidationIssue).msg === "string" &&
    Array.isArray((value as ValidationIssue).loc)
  );
}

/**
 * Parse FastAPI {"detail": string | ValidationIssue[]} payloads cleanly.
 * Never echoes raw user inputs or secrets.
 */
export function parseApiErrorResponse(
  status: number,
  body: unknown,
  retryAfterHeader: string | null = null,
): ApiError {
  const retryAfterSeconds = parseRetryAfterHeader(retryAfterHeader);

  if (typeof body === "object" && body !== null && "detail" in body) {
    const rawDetail = (body as { detail: unknown }).detail;

    if (typeof rawDetail === "string" && rawDetail.trim().length > 0) {
      return new ApiError({
        status,
        detail: rawDetail,
        retryAfterSeconds,
      });
    }

    if (Array.isArray(rawDetail)) {
      const fieldErrors: Record<string, string> = {};
      const messages: string[] = [];

      for (const issue of rawDetail) {
        if (!isValidationIssue(issue)) continue;
        const lastSegment = issue.loc[issue.loc.length - 1];
        const fieldKey =
          typeof lastSegment === "string" && lastSegment !== "body" && lastSegment !== "query"
            ? lastSegment
            : "_form";
        const cleanMsg = issue.msg.replace(/^Value error,\s*/i, "");
        if (!fieldErrors[fieldKey]) {
          fieldErrors[fieldKey] = cleanMsg;
        }
        messages.push(cleanMsg);
      }

      return new ApiError({
        status,
        detail: messages[0] || "Please check the highlighted fields and try again.",
        fieldErrors,
        retryAfterSeconds,
      });
    }
  }

  return new ApiError({
    status,
    detail: defaultMessageForStatus(status),
    retryAfterSeconds,
  });
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested record was not found.";
    case 409:
      return "This action conflicts with the current library record. Refresh and try again.";
    case 422:
      return "Please check your input and try again.";
    case 429:
      return "Too many requests. Please wait a moment before trying again.";
    case 503:
      return "The service is temporarily unavailable. Please try again shortly.";
    default:
      return "Something went wrong while contacting the library server.";
  }
}
