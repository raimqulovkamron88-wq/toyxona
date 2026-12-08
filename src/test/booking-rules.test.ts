import { describe, expect, it } from "vitest";
import { overlaps, validDate, validHours } from "@/lib/booking-rules";

describe("booking rules", () => {
  it("rejects past dates and invalid calendar days", () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    expect(validDate("2026-11-20", now)).toBe(false);
    expect(validDate("2026-02-30", now)).toBe(false);
    expect(validDate("2026-12-05", now)).toBe(true);
  });
  it("birthday rooms need at least 2 hours between 10:00 and 23:00", () => {
    expect(validHours(10, 1)).toBe(false);
    expect(validHours(9, 2)).toBe(false);
    expect(validHours(21, 3)).toBe(false);
    expect(validHours(20, 3)).toBe(true);
  });
  it("hourly bookings may not overlap", () => {
    const taken = [{ start_hour: 12, hours: 3 }];
    expect(overlaps(taken, 14, 2)).toBe(true);
    expect(overlaps(taken, 15, 2)).toBe(false);
    expect(overlaps([{ start_hour: null, hours: 0 }], 15, 2)).toBe(true);
  });
});
