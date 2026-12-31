"use client";

import { useState } from "react";
import { CheckCheck, Clock3, Send, Trash2 } from "lucide-react";
import { Modal } from "@/components/modal";
import type { CheckNote, Submission } from "@/lib/types";
import { zoned } from "@/lib/utils";
import { useToast } from "../admin-shell";
import { api } from "../use-data";

/** Write a note to the employee who made a record, and see whether they have read it. */
export function NoteDialog({ sub, title, notes, onClose, onChange }: { sub: Submission; title: string; notes: CheckNote[]; onClose: () => void; onChange: () => void }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setErr("");
    try {
      await fn();
      setText("");
      toast(ok);
      onChange();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="ملاحظة للموظف · Note to employee">
      <div className="flex flex-col gap-4">
        <p className="text-[14px] text-ink-2">
          <b>{sub.employee_name}</b> · {title} · <span className="num">{zoned(sub.submitted_at).date}</span>
        </p>
        {notes.map((n) => (
          <div key={n.id} className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-3">
            <div className="min-w-0 flex-1">
              <p dir="auto" className="whitespace-pre-wrap break-words text-[14px]">
                {n.text}
              </p>
              <p className={`mt-1.5 flex items-center gap-1.5 text-[12px] ${n.read_at ? "text-green" : "text-warn"}`}>
                {n.read_at ? <CheckCheck className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
                {n.read_at ? `تم الاطلاع · Read ${zoned(n.read_at).date} ${zoned(n.read_at).time}` : "لم يطّلع بعد · Not read yet"}
              </p>
            </div>
            {!n.read_at && (
              <button className="btn btn-danger btn-sm btn-icon" disabled={busy} onClick={() => run(() => api(`/api/admin/notes?id=${encodeURIComponent(n.id)}`, "DELETE"), "Note deleted")} aria-label="Delete note">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <div>
          <label htmlFor="admin-note" className="label">
            الملاحظة · Note
          </label>
          <textarea id="admin-note" dir="auto" rows={3} maxLength={1000} className="field" value={text} onChange={(e) => setText(e.target.value)} />
          <p className="mt-1.5 text-[12px] text-ink-3" dir="rtl">
            تظهر للموظف عند فتحه هذه القائمة المرة القادمة، ولا يكمل التشييك إلا بعد الضغط على «تم الاطلاع».
          </p>
        </div>
        {err && <p className="text-[13px] text-danger">{err}</p>}
        <button className="btn btn-primary" disabled={busy || !text.trim()} onClick={() => run(() => api("/api/admin/notes", "POST", { submission_id: sub.id, text }), "Note sent · أُرسلت الملاحظة")}>
          <Send className="h-4 w-4" /> إرسال · Send
        </button>
      </div>
    </Modal>
  );
}
