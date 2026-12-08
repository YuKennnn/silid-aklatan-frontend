import {
  MAX_CHANGE_REASON_LENGTH,
  MAX_TEXT_LENGTH,
  MIN_CHANGE_REASON_LENGTH,
  SUBJECTS,
  type Subject,
} from "./constants";
import { getDueDateBounds } from "./date";
import type { Book, BookCreateInput, BookUpdateInput } from "./types";

/** Mirrors backend app/schemas/profile.py temporary student ID rule. */
export const STUDENT_ID_REGEX = /^[0-9-]{4,20}$/;

/** Mirrors backend app/schemas/book.py clean_text(). */
export function cleanText(value: string): string {
  return value.replace(/\0/g, "").trim().replace(/\s+/g, " ");
}

export function normalizeStudentId(value: string): string {
  return value.trim();
}

export function validateStudentId(value: string): string | null {
  const cleaned = normalizeStudentId(value);
  if (!cleaned) {
    return "Enter your student ID.";
  }
  if (!STUDENT_ID_REGEX.test(cleaned)) {
    return "Student ID must be 4 to 20 characters using digits and dashes only (for example, 2023-00123).";
  }
  return null;
}

export function isValidSubject(value: string): value is Subject {
  return (SUBJECTS as readonly string[]).includes(value);
}

export function validateBookTextField(label: string, value: string): string | null {
  const cleaned = cleanText(value);
  if (cleaned.length < 1) {
    return `${label} is required.`;
  }
  if (cleaned.length > MAX_TEXT_LENGTH) {
    return `${label} must be ${MAX_TEXT_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateBookCreateForm(draft: {
  title: string;
  author: string;
  subject: string;
}): { errors: Record<string, string>; payload: BookCreateInput | null } {
  const errors: Record<string, string> = {};
  const titleError = validateBookTextField("Title", draft.title);
  const authorError = validateBookTextField("Author", draft.author);
  if (titleError) errors.title = titleError;
  if (authorError) errors.author = authorError;
  if (!isValidSubject(draft.subject)) {
    errors.subject = "Choose a subject from the catalog list.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  return {
    errors: {},
    payload: {
      title: cleanText(draft.title),
      author: cleanText(draft.author),
      subject: draft.subject as Subject,
    },
  };
}

/**
 * Build a strict PATCH /books/{id} payload containing only changed, non-null fields.
 * Backend rejects empty {} and null fields with 422.
 */
export function buildBookPatchPayload(
  original: Pick<Book, "title" | "author" | "subject">,
  draft: { title: string; author: string; subject: string },
): { errors: Record<string, string>; payload: BookUpdateInput | null } {
  const { errors, payload: validated } = validateBookCreateForm(draft);
  if (!validated) {
    return { errors, payload: null };
  }

  const patch: BookUpdateInput = {};
  if (validated.title !== cleanText(original.title)) {
    patch.title = validated.title;
  }
  if (validated.author !== cleanText(original.author)) {
    patch.author = validated.author;
  }
  if (validated.subject !== original.subject) {
    patch.subject = validated.subject;
  }

  if (Object.keys(patch).length === 0) {
    return {
      errors: { _form: "Change at least one field before saving." },
      payload: null,
    };
  }

  return { errors: {}, payload: patch };
}

export function validateReason(value: string): string | null {
  return validateBookTextField("Reason", value);
}

/** Mirrors backend app/schemas/account.py ChangeReason (3..200 chars after clean_text). */
export function validateChangeReason(value: string): string | null {
  const cleaned = cleanText(value);
  if (cleaned.length < MIN_CHANGE_REASON_LENGTH) {
    return `Reason must be at least ${MIN_CHANGE_REASON_LENGTH} characters.`;
  }
  if (cleaned.length > MAX_CHANGE_REASON_LENGTH) {
    return `Reason must be ${MAX_CHANGE_REASON_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateChatMessage(value: string): string | null {
  const cleaned = cleanText(value);
  if (cleaned.length < 1) {
    return "Describe the topic, subject, or course you need books for.";
  }
  if (cleaned.length > MAX_TEXT_LENGTH) {
    return `Keep your request within ${MAX_TEXT_LENGTH} characters.`;
  }
  return null;
}

/** Validate optional YYYY-MM-DD due date against Philippine today..+30 days. */
export function validateDueDate(value: string, now: Date = new Date()): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return "Choose a valid calendar date.";
  }
  const { min, max } = getDueDateBounds(now);
  if (trimmed < min || trimmed > max) {
    return `Due date must be between ${min} and ${max} (Philippine time).`;
  }
  return null;
}
