"use client";

import { reportRange, withMissed } from "./slots";
import type { Checklist, Submission } from "./types";

/*
 * Loading a month of records for reports without hitting size limits:
 * - records (with signatures) come in four date slices, fetched together;
 * - photos (DLC print-outs, several hundred KB each) are fetched one record at a time, a few in parallel.
 */

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-store" });
  if (r.status === 401) {
    location.reload();
    throw new Error("Signed out");
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error || `Could not load records (${r.status})`);
  return j as T;
}

/** Splits [from, to) into n equal slices. */
export function slices(from: string, to: string, n = 4) {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  const step = Math.ceil((b - a) / n);
  const out: { from: string; to: string }[] = [];
  for (let t = a; t < b; t += step) out.push({ from: new Date(t).toISOString(), to: new Date(Math.min(t + step, b)).toISOString() });
  return out;
}

/** A month's records, oldest first, with an N/C row for each missed check. */
export async function loadMonth(c: Checklist, month: string) {
  const { from, to } = reportRange(month);
  const [rows, earlier] = await Promise.all([
    loadRecords(c.id, from, to),
    json<Submission[]>(`/api/admin/submissions?checklist=${encodeURIComponent(c.id)}&to=${from}&limit=1`),
  ]);
  return withMissed(c, rows, month, earlier.length > 0, new Date());
}

async function loadRecords(checklistId: string, from: string, to: string) {
  const parts = await Promise.all(
    slices(from, to).map((s) =>
      json<Submission[]>(`/api/admin/submissions?signatures=1&checklist=${encodeURIComponent(checklistId)}&from=${s.from}&to=${s.to}&limit=5000`),
    ),
  );
  const seen = new Set<string>();
  return parts.flat().filter((r) => !seen.has(r.id) && seen.add(r.id));
}

/** Records that should have a photo (a photo field ticked). */
export function needsPhotos(c: Pick<Checklist, "fields">, rows: Submission[]) {
  const keys = c.fields.filter((f) => f.photo).map((f) => f.key);
  return keys.length ? rows.filter((r) => keys.some((k) => r.values[k] === true)) : [];
}

/** Adds photos to the records that have them, a few requests at a time. */
export async function addPhotos(
  rows: Submission[],
  targets: Submission[],
  get: (id: string) => Promise<Record<string, string>>,
  onProgress?: (done: number, total: number) => void,
) {
  const byId = new Map<string, Record<string, string>>();
  let i = 0;
  let done = 0;
  const worker = async () => {
    while (i < targets.length) {
      const r = targets[i++];
      try {
        byId.set(r.id, await get(r.id));
      } catch {
        byId.set(r.id, {});
      }
      onProgress?.(++done, targets.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, targets.length) }, worker));
  return rows.map((r) => (byId.has(r.id) ? { ...r, photos: byId.get(r.id) } : r));
}

export const adminPhotos = (id: string) => json<Submission>(`/api/admin/submissions/${encodeURIComponent(id)}`).then((s) => s.photos ?? {});
