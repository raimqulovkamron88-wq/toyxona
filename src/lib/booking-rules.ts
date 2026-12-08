// Pure booking rules shared by the /api/bookings route and its tests.
export const HALLS = ["a", "b", "c", "ba", "bb", "bc"] as const;
export const HOURLY = ["a", "b", "c", "ba", "bb", "bc"]; // all halls: booked by the hour, several bookings per day
export const OPEN_H = 10;
export const CLOSE_H = 23;

export const clean = (v: unknown, n: number) =>
  String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export function validDate(s: string, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) return false;
  return d.getTime() >= now - 36 * 3600 * 1000; // no bookings in the past
}

export function validHours(start: number, hours: number) {
  return Number.isInteger(start) && Number.isInteger(hours) && hours >= 2 && hours <= 8 && start >= OPEN_H && start + hours <= CLOSE_H;
}

export type Slot = { start_hour: number | null; hours: number };
export function overlaps(existing: Slot[], start: number, hours: number) {
  return existing.some((r) => r.start_hour == null || (start < r.start_hour + (r.hours || 1) && r.start_hour < start + hours));
}