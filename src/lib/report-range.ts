// Date ranges for reports. The Philippines has no daylight saving: Manila is always UTC+8, so a "day" runs 00:00–24:00 Manila time.
// Pure (no database) so it can be tested on its own.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const OFFSET = 8 * HOUR;

export type Preset = "today" | "yesterday" | "7d" | "30d" | "month" | "custom";
export const PRESETS: { id: Preset; label: string; growth: boolean }[] = [
  { id: "today", label: "Today", growth: false },
  { id: "yesterday", label: "Yesterday", growth: false },
  { id: "7d", label: "Last 7 days", growth: false },
  { id: "30d", label: "Last 30 days", growth: true },
  { id: "month", label: "This month", growth: true },
];

/** 2026-12-16 for a moment in time, as the clock on the wall in Manila. */
export function manilaYmd(d: Date): string {
  return new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;
export function validYmd(s: unknown): s is string {
  if (typeof s !== "string" || !YMD.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** The instant a Manila day starts. */
export function startOfManilaDay(ymd: string): Date {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) - OFFSET);
}

const addDays = (ymd: string, n: number) => manilaYmd(new Date(startOfManilaDay(ymd).getTime() + n * DAY + 12 * HOUR));

export type Range = {
  preset: Preset;
  /** Inclusive start, exclusive end, as real instants. */
  from: Date;
  to: Date;
  fromYmd: string;
  toYmd: string;
  /** Every Manila day in the range, oldest first. */
  days: string[];
  /** The plan's history limit moved the start date. */
  clamped: boolean;
};

export const MAX_DAYS = 366;

/**
 * @param reportDays how many days back the plan allows (Infinity = no limit)
 */
export function resolveRange(preset: string | undefined, fromYmd: string | undefined, toYmd: string | undefined, reportDays: number, now = new Date()): Range {
  const today = manilaYmd(now);
  const known = PRESETS.find((p) => p.id === preset)?.id ?? (preset === "custom" ? "custom" : undefined);
  let p: Preset = known ?? "7d";
  let from = today;
  let to = today;

  if (p === "custom") {
    if (validYmd(fromYmd) && validYmd(toYmd)) {
      from = fromYmd <= toYmd ? fromYmd : toYmd;
      to = fromYmd <= toYmd ? toYmd : fromYmd;
    } else p = "7d";
  }
  if (p === "today") from = to = today;
  else if (p === "yesterday") from = to = addDays(today, -1);
  else if (p === "7d") from = addDays(today, -6);
  else if (p === "30d") from = addDays(today, -29);
  else if (p === "month") from = `${today.slice(0, 7)}-01`;

  if (to > today) to = today; // nothing has been sold in the future
  if (from > to) from = to;

  let clamped = false;
  if (Number.isFinite(reportDays)) {
    const earliest = addDays(today, -(reportDays - 1));
    if (from < earliest) {
      from = earliest;
      clamped = true;
    }
    if (to < earliest) to = earliest;
  }
  // Never more than a year in one go.
  const longest = addDays(to, -(MAX_DAYS - 1));
  if (from < longest) {
    from = longest;
    clamped = true;
  }

  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);

  return { preset: p, from: startOfManilaDay(from), to: new Date(startOfManilaDay(to).getTime() + DAY), fromYmd: from, toYmd: to, days, clamped };
}

/** "Dec 16" / "Mon" style labels for charts and tables. */
export function dayLabel(ymd: string, style: "short" | "long" = "short"): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-PH", { timeZone: "UTC", ...(style === "short" ? { month: "short", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }) }).format(d);
}
