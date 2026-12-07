import { describe, expect, it } from "vitest";
import { addCalendarDays, formatManilaDate, getDueDateBounds, getManilaDateIso } from "@/lib/date";

describe("Asia/Manila date helpers", () => {
  it("computes Philippine day across UTC midnight boundary", () => {
    // 2026-12-06 16:30 UTC is already 2026-12-07 00:30 in Manila (UTC+8).
    const moment = new Date("2026-12-06T16:30:00Z");
    expect(getManilaDateIso(moment)).toBe("2026-12-07");
  });

  it("computes due date bounds of today, +7 default, and +30 max in Philippine time", () => {
    const moment = new Date("2026-12-06T04:00:00Z"); // 2026-12-06 12:00 PH
    const bounds = getDueDateBounds(moment);
    expect(bounds.min).toBe("2026-12-06");
    expect(bounds.defaultDue).toBe("2026-12-13");
    expect(bounds.max).toBe("2027-01-05");
  });

  it("adds calendar days cleanly across year boundary", () => {
    expect(addCalendarDays("2026-12-28", 7)).toBe("2027-01-04");
  });

  it("returns em-dash for null or malformed timestamps", () => {
    expect(formatManilaDate(null)).toBe("—");
    expect(formatManilaDate("not-a-date")).toBe("—");
  });
});
