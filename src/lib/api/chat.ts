import type { ChatResponse } from "../types";
import { apiRequest, type ApiFetchOptions } from "./client";

export function getBookRecommendations(
  message: string,
  options?: ApiFetchOptions,
): Promise<ChatResponse> {
  return apiRequest<ChatResponse>("/chat/recommendations", {
    ...options,
    method: "POST",
    body: { message },
  });
}
