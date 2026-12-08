import { getPublicEnv } from "../env";
import { getSupabaseClient } from "../supabase";
import { ApiError, parseApiErrorResponse } from "./errors";

const DEFAULT_TIMEOUT_MS = 70_000;
const SLOW_REQUEST_THRESHOLD_MS = 4_000;

export interface ApiFetchOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH";
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Skip attaching Bearer token (for public health endpoints only). */
  skipAuth?: boolean;
  /** Injectable token provider for unit tests. */
  getAccessToken?: () => Promise<string | null>;
  /** Injectable token refresher for unit tests (used once on 401 before signing out). */
  refreshAccessToken?: () => Promise<string | null>;
  /** Injectable fetch implementation for unit tests. */
  fetchImpl?: typeof fetch;
  /** Injectable base URL override for unit tests. */
  baseUrl?: string;
}

export interface ApiResponse<T> {
  status: number;
  data: T;
}

export type AuthLifecycleEvent =
  | { type: "unauthorized"; detail: string }
  | { type: "deactivated"; detail: string }
  | { type: "role_changed"; detail: string };

type SlowStateListener = (isSlow: boolean) => void;
type AuthEventListener = (event: AuthLifecycleEvent) => void;

const slowListeners = new Set<SlowStateListener>();
const authEventListeners = new Set<AuthEventListener>();
let activeSlowRequests = 0;
let inFlightTokenRefresh: Promise<string | null> | null = null;

function notifySlowListeners() {
  const slow = activeSlowRequests > 0;
  for (const listener of slowListeners) {
    listener(slow);
  }
}

function notifyAuthEvent(event: AuthLifecycleEvent) {
  for (const listener of authEventListeners) {
    listener(event);
  }
}

/** Subscribe to Render cold-start slow-request indicator (>4s in flight). */
export function subscribeSlowRequests(listener: SlowStateListener): () => void {
  slowListeners.add(listener);
  listener(activeSlowRequests > 0);
  return () => {
    slowListeners.delete(listener);
  };
}

/** Subscribe to mid-session 401 expiry and 403 account-deactivation events. */
export function subscribeAuthEvents(listener: AuthEventListener): () => void {
  authEventListeners.add(listener);
  return () => {
    authEventListeners.delete(listener);
  };
}

async function defaultGetAccessToken(): Promise<string | null> {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function defaultRefreshAccessToken(): Promise<string | null> {
  if (inFlightTokenRefresh) {
    return inFlightTokenRefresh;
  }

  inFlightTokenRefresh = (async () => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.refreshSession();
      if (error || !data.session?.access_token) {
        return null;
      }
      return data.session.access_token;
    } catch {
      return null;
    } finally {
      inFlightTokenRefresh = null;
    }
  })();

  return inFlightTokenRefresh;
}

/**
 * Single typed HTTP transport to the FastAPI backend.
 * - Sends Supabase access token via Authorization: Bearer (never cookies).
 * - Never logs access tokens, headers, or student IDs.
 * - Retries once after refreshing session on 401; emits sign-out event if still unauthorized.
 * - Normalizes 401/403/404/409/422/429(Retry-After)/500/503 errors cleanly.
 */
export async function apiRequestWithMeta<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiResponse<T>> {
  const {
    method = "GET",
    body,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    skipAuth = false,
    getAccessToken = defaultGetAccessToken,
    refreshAccessToken = defaultRefreshAccessToken,
    fetchImpl = fetch,
    baseUrl = getPublicEnv().apiUrl,
  } = options;

  let currentToken: string | null = null;
  if (!skipAuth) {
    currentToken = await getAccessToken();
  }

  let serializedBody: string | undefined;
  if (body !== undefined) {
    serializedBody = JSON.stringify(body);
  }

  function buildHeaders(token: string | null): Headers {
    const headers = new Headers();
    headers.set("Accept", "application/json");
    if (!skipAuth && token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (serializedBody !== undefined) {
      headers.set("Content-Type", "application/json");
    }
    return headers;
  }

  const controller = new AbortController();
  let timedOut = false;
  let markedSlow = false;

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const slowTimer = setTimeout(() => {
    markedSlow = true;
    activeSlowRequests += 1;
    notifySlowListeners();
  }, SLOW_REQUEST_THRESHOLD_MS);

  const timeoutTimer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  async function execute(token: string | null): Promise<{
    response: Response;
    parsedBody: unknown;
  }> {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: buildHeaders(token),
      body: serializedBody,
      credentials: "omit",
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    let parsedBody: unknown = null;
    if (contentType.includes("application/json")) {
      parsedBody = await response.json().catch(() => null);
    }

    return { response, parsedBody };
  }

  try {
    let { response, parsedBody } = await execute(currentToken);

    if (!skipAuth && response.status === 401) {
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken && refreshedToken !== currentToken) {
        ({ response, parsedBody } = await execute(refreshedToken));
      }
    }

    if (!response.ok) {
      const apiError = parseApiErrorResponse(
        response.status,
        parsedBody,
        response.headers.get("Retry-After"),
      );

      if (!skipAuth) {
        if (apiError.status === 401) {
          notifyAuthEvent({ type: "unauthorized", detail: apiError.detail });
        } else if (apiError.status === 403) {
          const lowered = apiError.detail.toLowerCase();
          if (lowered.includes("not active")) {
            notifyAuthEvent({ type: "deactivated", detail: apiError.detail });
          } else if (lowered.includes("own role changed")) {
            notifyAuthEvent({ type: "role_changed", detail: apiError.detail });
          }
        }
      }

      throw apiError;
    }

    return {
      status: response.status,
      data: parsedBody as T,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (timedOut) {
      throw new ApiError({
        status: 0,
        detail:
          "The library server took too long to respond. It may still be waking up — please try again.",
        isNetworkError: true,
        isTimeout: true,
      });
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new ApiError({
      status: 0,
      detail: "Unable to reach the library server. Check your connection and try again.",
      isNetworkError: true,
    });
  } finally {
    clearTimeout(slowTimer);
    clearTimeout(timeoutTimer);
    if (signal) {
      signal.removeEventListener("abort", onExternalAbort);
    }
    if (markedSlow) {
      activeSlowRequests = Math.max(activeSlowRequests - 1, 0);
      notifySlowListeners();
    }
  }
}

export async function apiRequest<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { data } = await apiRequestWithMeta<T>(path, options);
  return data;
}
