"use client";

import { useCallback, useEffect, useState } from "react";

const memory = new Map<string, unknown>();

/** What a page already loaded in this visit, so the next page can show it before its own request returns. */
export function remembered<T>(url: string) {
  return (memory.get(url) as T | undefined) ?? null;
}

/**
 * Reads a public endpoint. Shows the remembered answer at once, then refreshes it now and every `everyMs`
 * while the page is on screen.
 */
export function useLive<T>(url: string, everyMs = 0) {
  const [data, setData] = useState<T | null>(() => remembered<T>(url));
  const [error, setError] = useState<"" | "missing" | "offline">("");

  const load = useCallback(async () => {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) return setError(r.status === 404 ? "missing" : "offline");
      const j = (await r.json()) as T;
      memory.set(url, j);
      setData(j);
      setError("");
    } catch {
      setError("offline");
    }
  }, [url]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the current state from the server
    load();
    if (!everyMs) return;
    const t = setInterval(() => document.visibilityState === "visible" && load(), everyMs);
    return () => clearInterval(t);
  }, [load, everyMs]);

  return { data, error, reload: load };
}
