"use client";

import { useCallback, useEffect, useState } from "react";

const memory = new Map<string, unknown>();

/** What a page already loaded in this visit, so the next page can show it before its own request returns. */
export function remembered<T>(url: string) {
  return (memory.get(url) as T | undefined) ?? null;
}

type Answer = { status: number; data?: unknown };
const underway = new Map<string, Promise<Answer>>();

/** One request at a time for each address, however many parts of a page ask for it. */
function read(url: string) {
  const running = underway.get(url);
  if (running) return running;
  const request = (async () => {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) return { status: r.status };
    const data: unknown = await r.json();
    memory.set(url, data);
    return { status: r.status, data };
  })().finally(() => underway.delete(url));
  underway.set(url, request);
  return request;
}

/** Fetches what a page is about to need, before it opens. */
export function warm(url: string) {
  if (!memory.has(url)) read(url).catch(() => {});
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
      const { status, data } = await read(url);
      if (!data) return setError(status === 404 ? "missing" : "offline");
      setData(data as T);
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
