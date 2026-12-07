import type { AuthenticatedUser, Profile } from "../types";
import { apiRequest, type ApiFetchOptions } from "./client";

/** Sign-in check returning verified user_id and email from Supabase token. */
export function getAuthMe(options?: ApiFetchOptions): Promise<AuthenticatedUser> {
  return apiRequest<AuthenticatedUser>("/auth/me", options);
}

/**
 * Fetch caller's authoritative profile. Must be called first after sign-in:
 * creates a student profile on first login and returns backend-enforced role.
 */
export function getMyProfile(options?: ApiFetchOptions): Promise<Profile> {
  return apiRequest<Profile>("/me", options);
}

/** One-time permanent Student ID submission (students only). */
export function saveStudentId(
  studentId: string,
  options?: ApiFetchOptions,
): Promise<Profile> {
  return apiRequest<Profile>("/me/student-id", {
    ...options,
    method: "PUT",
    body: { student_id: studentId.trim() },
  });
}
