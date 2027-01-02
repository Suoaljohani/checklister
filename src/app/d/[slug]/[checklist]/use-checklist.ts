"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Staff } from "@/components/staff";
import { errorText } from "@/lib/messages";
import type { Checklist, Field, FieldValue } from "@/lib/types";
import { shiftBlock, type FormData } from "./shift-rules";

const empty = (v: FieldValue | undefined) => v === undefined || v === null || v === "";

export type LockedList = { checklist: Pick<Checklist, "title_en" | "title_ar" | "icon">; accounts: boolean };

/** Loading, answering and sending one checklist. Everything here is state and rules; the screens only draw it. */
export function useChecklist({ id, slug, staff, signOut }: { id: string; slug: string; staff: Staff | null; signOut: () => void }) {
  const router = useRouter();
  const [data, setData] = useState<FormData | null>(null);
  const [missing, setMissing] = useState(false);
  const [locked, setLocked] = useState<LockedList | null>(null);
  // Proof that the employee entered their password for this visit. In memory only: leaving the page locks it again.
  const [token, setToken] = useState("");
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [signing, setSigning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [noteCheck, setNoteCheck] = useState(0);
  const [done, setDone] = useState<{ at: string; flagged: boolean } | null>(null);

  const load = useCallback(
    async (unlock = "") => {
      try {
        const r = await fetch(`/api/public/checklists/${id}`, { cache: "no-store", headers: unlock ? { "x-unlock": unlock } : undefined });
        const j = await r.json().catch(() => ({}));
        if (r.status === 403 && j.locked) {
          setToken("");
          setLocked({ checklist: j.checklist, accounts: !!j.accounts });
          return;
        }
        if (!r.ok) return setMissing(true);
        setToken(unlock);
        setLocked(null);
        setData(j);
      } catch {
        setMissing(true);
      }
    },
    [id],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the checklist from the server
    load();
  }, [load]);

  const askToSignIn = useCallback(() => router.replace(`/d/${slug}?next=${encodeURIComponent(id)}`), [router, slug, id]);

  const fields = data?.checklist.fields.filter((f) => f.type !== "heading") ?? [];
  const incomplete = (f: Field) =>
    (f.required && empty(values[f.key])) ||
    (!!f.photo && values[f.key] === true && !photos[f.key]) ||
    (f.type === "number" && !empty(values[f.key]) && Number.isNaN(Number(values[f.key])));
  const remaining = fields.filter(incomplete);
  const required = fields.filter((f) => f.required).length;

  const clearError = (key: string) => setErrors((e) => (e[key] ? { ...e, [key]: false } : e));

  function answer(key: string, v: FieldValue) {
    setValues((s) => ({ ...s, [key]: v }));
    clearError(key);
    // A photo proves the "yes"; without it the photo no longer belongs to the answer.
    if (v !== true && key in photos) setPhotos((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== key)));
  }
  function attach(key: string, jpeg: string) {
    setPhotos((p) => ({ ...p, [key]: jpeg }));
    clearError(key);
  }
  /** Ticks every item still unanswered, except those that need a photo. */
  function markAllOk() {
    const open = fields.filter((f) => f.type === "check" && !f.photo && empty(values[f.key]));
    setValues((s) => ({ ...s, ...Object.fromEntries(open.map((f) => [f.key, true])) }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(open.map((f) => [f.key, false])) }));
  }

  /** Opens the signature, or points at the first thing still missing. */
  function review() {
    if (!data || shiftBlock(data.shift, staff?.allowed_shifts)) return;
    setFailure("");
    setErrors(Object.fromEntries(remaining.map((f) => [f.key, true])));
    if (!remaining.length) return setSigning(true);
    const first = document.getElementById(`f-${remaining[0].key}`);
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
    first?.focus({ preventScroll: true });
  }

  async function submit(signature: string) {
    if (!data || !staff) return;
    setBusy(true);
    setFailure("");
    try {
      const r = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          checklist_id: data.checklist.id,
          employee_name: staff.name,
          employee_no: staff.no,
          values,
          signature,
          photos,
          note,
          unlock: token,
        }),
      });
      const j = await r.json();
      if (r.status === 401 && j.signin) {
        signOut();
        return askToSignIn();
      }
      if (r.status === 403 && j.locked) {
        setData(null);
        return void load();
      }
      if (!r.ok) {
        // A note arrived while the form was open: show it and keep the answers.
        if (j.unread) setNoteCheck((n) => n + 1);
        if (j.duplicate || j.not_allowed || j.outside) load(token);
        setFailure(j.error_ar ? `${j.error_ar} · ${j.error}` : errorText(j.error, "تعذّر الإرسال، حاول مرة أخرى"));
        return;
      }
      setDone({ at: j.submitted_at, flagged: j.flagged });
    } catch {
      setFailure("تعذّر الإرسال، تأكد من الاتصال · Could not submit, check your connection");
    } finally {
      setSigning(false);
      setBusy(false);
    }
  }

  return {
    data,
    missing,
    locked,
    load,
    unlocked: !!token,
    askToSignIn,
    values,
    answer,
    photos,
    attach,
    note,
    setNote,
    markAllOk,
    errors,
    remaining,
    progress: required ? 1 - Math.min(remaining.length, required) / required : 1,
    review,
    signing,
    closeSignature: useCallback(() => setSigning(false), []),
    submit,
    busy,
    failure,
    noteCheck,
    done,
  };
}
