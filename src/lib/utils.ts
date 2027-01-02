import type { Checklist, Field, FieldValue } from "./types";

export const TZ = "Asia/Riyadh";

export function uid(prefix = "") {
  const r =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return prefix ? `${prefix}-${r}` : r;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Pieces of a date as seen in the hospital time zone. */
export function zoned(iso: string | Date, tz = TZ) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const get = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(d);
  return {
    date: get({ day: "2-digit", month: "2-digit", year: "numeric" }),
    dayKey: new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d),
    day: get({ weekday: "long" }),
    dayShort: get({ weekday: "short" }),
    dayAr: new Intl.DateTimeFormat("ar-SA", { timeZone: tz, weekday: "long" }).format(d),
    time: new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(d),
    /** 24-hour time, as shift windows are written. */
    clock: get({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    monthLabel: get({ month: "long", year: "numeric" }),
    monthShort: get({ month: "2-digit", year: "numeric" }),
  };
}

/** UTC ISO bounds of a calendar month (YYYY-MM) in the hospital time zone (UTC+3, no DST). */
export function monthRange(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const from = new Date(Date.UTC(y, m - 1, 1, -3));
  const to = new Date(Date.UTC(y, m, 1, -3));
  return { from: from.toISOString(), to: to.toISOString(), days: new Date(Date.UTC(y, m, 0)).getUTCDate() };
}

export function currentMonth() {
  return zoned(new Date()).dayKey.slice(0, 7);
}

export function isOutOfRange(f: Field, v: FieldValue) {
  if (f.type !== "number" || v === null || v === "" || v === undefined) return false;
  const n = Number(v);
  if (Number.isNaN(n)) return false;
  return (f.min != null && n < f.min) || (f.max != null && n > f.max);
}

export function isFlagged(c: Checklist, values: Record<string, FieldValue>) {
  return c.fields.some(
    (f) => isOutOfRange(f, values[f.key]) || ((f.type === "yesno" || f.type === "check") && values[f.key] === false),
  );
}

export function formatValue(f: Field, v: FieldValue) {
  if (v === null || v === undefined || v === "") return "";
  if (f.type === "yesno") return v ? "Yes" : "No";
  if (f.type === "check") return v ? "✓" : "✗";
  if (f.type === "number") return `${v}${f.unit ? (f.unit === "%" ? "%" : ` ${f.unit}`) : ""}`;
  return String(v);
}

export function rangeLabel(f: Field) {
  if (f.type !== "number") return "";
  const u = f.unit ?? "";
  if (f.min != null && f.max != null) return `${f.min}–${f.max}${u}`;
  if (f.max != null) return `≤ ${f.max}${u}`;
  if (f.min != null) return `≥ ${f.min}${u}`;
  return "";
}

/** Fields that hold a value (everything except section headings). */
export function valueFields(c: Checklist) {
  return c.fields.filter((f) => f.type !== "heading");
}

/** Paper-style grid report: items down the side, entries across. */
export function isGrid(c: Checklist) {
  if (c.layout) return c.layout === "grid";
  return c.fields.some((f) => f.type === "heading") || valueFields(c).length > 6;
}

/** Shift letter for a time: M 7:00–14:59, A 15:00–22:59, N 23:00–6:59 (hospital time). */
export function shiftOf(iso: string | Date, tz = TZ) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(d));
  return h >= 7 && h < 15 ? "M" : h >= 15 && h < 23 ? "A" : "N";
}

/** Shift letter of a record: the recorded shift for shift-controlled checklists, else from the time. */
export function recordShift(r: { submitted_at: string; shift_code?: string | null }) {
  return r.shift_code ?? shiftOf(r.submitted_at);
}

/** "ديسمبر 2026" or "December 2026" for a YYYY-MM month. */
export function monthName(m: string, lang: "ar" | "en") {
  const locale = lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
}

/** "ديسمبر 2026 · December 2026" */
export const monthNames = (m: string) => `${monthName(m, "ar")} · ${monthName(m, "en")}`;

/** Printed in reports where a required check was not made. */
export const NC = "N/C";

/** dd/mm of a record's operating day (a 01:00 night check belongs to the date before). */
export function recordDay(r: { submitted_at: string; shift_date?: string | null }) {
  if (r.shift_date) return `${r.shift_date.slice(8, 10)}/${r.shift_date.slice(5, 7)}`;
  return zoned(r.submitted_at).date.slice(0, 5);
}
