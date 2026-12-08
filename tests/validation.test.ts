import { describe, expect, it } from "vitest";
import {
  buildBookPatchPayload,
  cleanText,
  validateBookCreateForm,
  validateChangeReason,
  validateChatMessage,
  validateDueDate,
  validateStudentId,
} from "@/lib/validation";

describe("validation helpers", () => {
  it("cleans whitespace and strips null bytes like backend clean_text", () => {
    expect(cleanText("  Clean\x00   Code \t 2nd  ")).toBe("Clean Code 2nd");
  });

  it("enforces student ID regex ^[0-9-]{4,20}$ after trimming", () => {
    expect(validateStudentId("  2023-00123  ")).toBeNull();
    expect(validateStudentId("123")).not.toBeNull();
    expect(validateStudentId("2023-ABC")).not.toBeNull();
    expect(validateStudentId("123456789012345678901")).not.toBeNull();
  });

  it("validates book creation payload and rejects invalid subjects", () => {
    const invalid = validateBookCreateForm({
      title: "  ",
      author: "Author",
      subject: "Not a Subject",
    });
    expect(invalid.payload).toBeNull();
    expect(invalid.errors.title).toBeDefined();
    expect(invalid.errors.subject).toBeDefined();

    const valid = validateBookCreateForm({
      title: "  Discrete   Mathematics ",
      author: "Kenneth Rosen",
      subject: "Mathematics",
    });
    expect(valid.errors).toEqual({});
    expect(valid.payload).toEqual({
      title: "Discrete Mathematics",
      author: "Kenneth Rosen",
      subject: "Mathematics",
    });
  });

  it("builds minimal PATCH payload and refuses empty diffs", () => {
    const original = {
      title: "Discrete Mathematics",
      author: "Kenneth Rosen",
      subject: "Mathematics",
    };

    const unchanged = buildBookPatchPayload(original, {
      title: "  Discrete   Mathematics  ",
      author: "Kenneth Rosen",
      subject: "Mathematics",
    });
    expect(unchanged.payload).toBeNull();
    expect(unchanged.errors._form).toContain("Change at least one field");

    const edited = buildBookPatchPayload(original, {
      title: "Discrete Mathematics and Its Applications",
      author: "Kenneth Rosen",
      subject: "Mathematics",
    });
    expect(edited.errors).toEqual({});
    expect(edited.payload).toEqual({
      title: "Discrete Mathematics and Its Applications",
    });
  });

  it("validates optional due_date within today..+30 Philippine days", () => {
    const now = new Date("2026-12-06T04:00:00Z"); // 2026-12-06 PH
    expect(validateDueDate("", now)).toBeNull();
    expect(validateDueDate("2026-12-06", now)).toBeNull();
    expect(validateDueDate("2027-01-05", now)).toBeNull();
    expect(validateDueDate("2026-12-05", now)).not.toBeNull();
    expect(validateDueDate("2027-01-06", now)).not.toBeNull();
  });

  it("enforces 1..300 char chatbot message rule", () => {
    expect(validateChatMessage("   ")).not.toBeNull();
    expect(validateChatMessage("a".repeat(301))).not.toBeNull();
    expect(validateChatMessage("Books on marine aquaculture")).toBeNull();
  });

  it("enforces 3..200 char account change reason rule after whitespace collapse", () => {
    expect(validateChangeReason("  ab  ")).not.toBeNull();
    expect(validateChangeReason("a".repeat(201))).not.toBeNull();
    expect(validateChangeReason("  Typo   at sign-up ")).toBeNull();
  });
});
