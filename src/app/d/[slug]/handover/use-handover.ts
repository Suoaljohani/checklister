"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HandoverView } from "@/lib/handover";

export type Message = { ar: string; en: string };
export type Action = { action: "start" | "confirm" | "refresh" | "cancel"; role?: string; department?: string; code?: string };

const OFFLINE: Message = { ar: "لا يوجد اتصال، حاول مرة أخرى", en: "No connection. Try again." };
const POLL_MS = 2500;

/** This person's endorsement, kept in step with the other phone. `undefined` until the first answer arrives. */
export function useHandover(enabled: boolean) {
  const [handover, setHandover] = useState<HandoverView | null | undefined>(undefined);
  const [error, setError] = useState<Message | null>(null);
  const [unavailable, setUnavailable] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  // Answers can arrive out of order; a poll sent before an action must not undo its result.
  const seq = useRef(0);

  const load = useCallback(async () => {
    const n = ++seq.current;
    try {
      const r = await fetch("/api/handover", { cache: "no-store" });
      const j = await r.json();
      if (n !== seq.current) return;
      if (!r.ok) return setUnavailable({ ar: j.error_ar, en: j.error });
      setUnavailable(null);
      setHandover(j.handover);
    } catch {
      // A missed poll is retried in a moment.
    }
  }, []);

  /** Returns whether the server accepted it. */
  const act = useCallback(async (body: Action) => {
    seq.current++;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/handover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      seq.current++;
      if (!r.ok) {
        setError({ ar: j.error_ar, en: j.error });
        return false;
      }
      setHandover(j.handover);
      return true;
    } catch {
      setError(OFFLINE);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const follow = enabled && !busy && !handover?.completed_at;
  useEffect(() => {
    if (!follow) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the current state from the server
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    return () => clearInterval(t);
  }, [follow, load]);

  return { handover, error, unavailable, busy, act };
}
