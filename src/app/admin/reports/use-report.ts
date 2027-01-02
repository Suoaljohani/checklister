"use client";

import { useEffect, useState } from "react";
import { addPhotos, adminPhotos, loadMonth, needsPhotos } from "@/lib/load-records";
import type { Checklist, Submission } from "@/lib/types";

type Loaded = { key: string; rows: Submission[]; /** Photos still on their way. */ photos?: { done: number; of: number }; error?: string };

/** A month of records for the paper form: records first, then their photos one by one (too big for one request). */
export function useReport(checklist: Checklist | undefined, month: string) {
  const key = `${checklist?.id}|${month}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!checklist) return;
    let live = true;
    const show = (next: Omit<Loaded, "key">) => live && setLoaded({ key, ...next });
    (async () => {
      const rows = await loadMonth(checklist, month);
      const targets = needsPhotos(checklist, rows);
      if (!targets.length) return show({ rows });
      // Announce the photos from the start, so the PDF waits for them.
      show({ rows, photos: { done: 0, of: targets.length } });
      const full = await addPhotos(rows, targets, adminPhotos, (done, of) => live && done < of && show({ rows, photos: { done, of } }));
      show({ rows: full });
    })().catch((e: Error) => show({ rows: [], error: e.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a refreshed copy of the same checklist is not a reason to load again
  }, [key]);

  // While another choice loads, never offer the previous month's file.
  const current = loaded?.key === key ? loaded : null;
  return { rows: current && !current.error ? current.rows : null, photos: current?.photos, error: current?.error };
}
