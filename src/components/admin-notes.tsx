"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCheck, MessageSquareWarning } from "lucide-react";
import { Modal } from "./modal";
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
    <Modal open={!!n} onClose={stay} required title="ملاحظة من الإدارة · Note from the admin">
      {n && z && (
        <div className="flex flex-col gap-4">
          <p className="flex items-center gap-2 text-[14px] text-ink-2">
            <MessageSquareWarning className="h-5 w-5 shrink-0 text-warn" />
            <span>
              على تشييكك بتاريخ · About your check on <span className="num text-ink">{z.date} · {z.time}</span>
            </span>
          </p>
          <p dir="auto" className="whitespace-pre-wrap break-words rounded-2xl bg-white/[0.08] p-4 text-[17px] font-medium leading-relaxed">
            {n.text}
          </p>
          {err && <p className="text-[14px] text-danger">لم يتم الحفظ، حاول مرة أخرى · Not saved, try again</p>}
          <button className="btn btn-primary h-[52px] w-full" onClick={confirm} disabled={busy} autoFocus>
            <CheckCheck className="h-5 w-5" /> تم الاطلاع · I have read this
          </button>
          <Link href={`/d/${slug}`} className="btn btn-ghost w-full">
            رجوع · Back
          </Link>
        </div>
      )}
    </Modal>
  );
}
