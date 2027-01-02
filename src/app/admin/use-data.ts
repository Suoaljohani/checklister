"use client";

import { useCallback, useEffect, useState } from "react";
import { errorText } from "@/lib/messages";

const FAILED = "تعذّر التنفيذ، حاول مرة أخرى";

/** Loads JSON for an admin page and refreshes it while the page is being looked at. */
export function useData<T>(url: string | null, pollMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    if (!url) return;
    try {
      const r = await fetch(url, { cache: "no-store" });
      // Signed out elsewhere: the shell shows the sign-in page again.
      if (r.status === 401) return location.reload();
      if (!r.ok) throw new Error();
      setData(await r.json());
      setError(false);
    } catch {
      setError(true);
    }
  }, [url]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on arrival
    reload();
    if (!pollMs) return;
    const t = setInterval(() => document.visibilityState === "visible" && reload(), pollMs);
    return () => clearInterval(t);
  }, [reload, pollMs]);

  return { data, error, reload, setData };
}

/** Sends a change. Throws an error that is ready to be shown. */
export async function api<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("تعذّر الاتصال، تأكد من الشبكة");
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(errorText(j.error, FAILED));
  return j as T;
}
