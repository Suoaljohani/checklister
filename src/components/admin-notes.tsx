"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCheck, MessageSquareWarning } from "lucide-react";
import { Bi } from "./bi";
import { Modal } from "./modal";
import { BACK } from "./page-motion";
import { zoned } from "@/lib/utils";

type Note = { id: string; text: string; record_at: string };
const stay = () => {};

/** The admin's unread notes about this checklist. Stays until the employee confirms reading each one. */
export function AdminNotes({ checklistId, slug, refresh }: { checklistId: string; slug: string; refresh: number }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/notes?checklist=${encodeURIComponent(checklistId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then(setNotes)
      .catch(() => {});
  }, [checklistId]);
  useEffect(load, [load, refresh]);

  const n = notes[0];
  async function confirm() {
    setBusy(true);
    setErr(false);
    try {
      const r = await fetch("/api/notes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: n.id }) });
      if (!r.ok) throw new Error();
      setNotes((x) => x.filter((y) => y.id !== n.id));
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  }
  const z = n ? zoned(n.record_at) : null;

  return (
    <Modal
      open={!!n}
      onClose={stay}
      required
      title={
        <>
          ملاحظة من الإدارة
          <span lang="en" className="en block text-[14px] text-ink-2">
            Note from the admin
          </span>
        </>
      }
    >
      {n && z && (
        <div className="grid gap-4">
          <p className="flex items-center gap-2.5 text-[15px] text-ink-2">
            <MessageSquareWarning className="h-6 w-6 shrink-0 text-warn" />
            <span>
              عن تشييكك يوم {z.dayAr} <span className="num text-ink">{z.date}</span> الساعة <span className="num text-ink">{z.clock}</span>
            </span>
          </p>
          <p dir="auto" className="cell whitespace-pre-wrap break-words bg-white/80 p-4 text-[18px] font-semibold leading-relaxed">
            {n.text}
          </p>
          {err && (
            <p role="alert" className="text-[14px] font-semibold text-danger">
              لم يُحفظ، حاول مرة أخرى · Not saved, try again
            </p>
          )}
          <button className="btn btn-primary tap min-h-[54px] w-full" onClick={confirm} disabled={busy} autoFocus>
            <CheckCheck className="h-5 w-5" /> <Bi ar="اطّلعت عليها" en="I have read this" />
          </button>
          <Link href={`/d/${slug}`} transitionTypes={BACK} className="btn btn-ghost tap w-full">
            <Bi ar="رجوع" en="Back" />
          </Link>
        </div>
      )}
    </Modal>
  );
}
