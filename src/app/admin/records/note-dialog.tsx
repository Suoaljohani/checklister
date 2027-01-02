"use client";

import { useState } from "react";
import { CheckCheck, Clock3, Send, Trash2 } from "lucide-react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import type { CheckNote, Submission } from "@/lib/types";
import { cx, zoned } from "@/lib/utils";
import { useFeedback } from "../feedback";
import { Field, IconButton } from "../ui";
import { api } from "../use-data";

/** Write a note to the employee who made a record, and see whether they have read it. */
export function NoteDialog({ sub, title, notes, onClose, onChange }: { sub: Submission; title: string; notes: CheckNote[]; onClose: () => void; onChange: () => void }) {
  const { ok } = useFeedback();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(change: () => Promise<unknown>, done: [ar: string, en: string]) {
    setBusy(true);
    setError("");
    try {
      await change();
      ok(...done);
      onChange();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const send = async () => {
    if (await run(() => api("/api/admin/notes", "POST", { submission_id: sub.id, text }), ["أُرسلت الملاحظة", "Note sent"])) setText("");
  };
  const remove = (id: string) => run(() => api(`/api/admin/notes?id=${encodeURIComponent(id)}`, "DELETE"), ["حُذفت الملاحظة", "Note deleted"]);

  return (
    <Modal open onClose={onClose} title={<Bi ar="ملاحظة للموظف" en="Note to employee" />}>
      <div className="flex flex-col gap-4">
        <p className="leading-snug">
          <bdi className="block text-[16px] font-bold">{sub.employee_name}</bdi>
          <span className="text-[14px] text-ink-2">
            <bdi>{title}</bdi>، <span className="num">{zoned(sub.submitted_at).date}</span>
          </span>
        </p>
        {notes.map((n) => (
          <NoteCard key={n.id} note={n} busy={busy} onRemove={() => remove(n.id)} />
        ))}
        <Field ar="الملاحظة" en="Note" hint="تظهر للموظف عند فتحه هذه القائمة المرة القادمة، ولا يكمل التشييك إلا بعد الضغط على «تم الاطلاع».">
          <textarea id="admin-note" dir="auto" rows={3} maxLength={1000} className="field" value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        {error && (
          <p role="alert" className="text-[14.5px] font-semibold text-danger">
            {error}
          </p>
        )}
        <button className="btn btn-primary tap" disabled={busy || !text.trim()} onClick={send}>
          <Send className="h-[18px] w-[18px] -scale-x-100" /> <Bi ar="إرسال" en="Send" />
        </button>
      </div>
    </Modal>
  );
}

function NoteCard({ note, busy, onRemove }: { note: CheckNote; busy: boolean; onRemove: () => void }) {
  const read = note.read_at ? zoned(note.read_at) : null;
  return (
    <div className="cell flex items-start gap-3 bg-white/80 p-4">
      <div className="min-w-0 flex-1">
        <p dir="auto" className="whitespace-pre-wrap break-words text-[15.5px]">
          {note.text}
        </p>
        <p className={cx("mt-1.5 flex items-center gap-1.5 text-[14px] font-semibold", read ? "text-green" : "text-warn")}>
          {read ? <CheckCheck className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
          {read ? (
            <>
              تم الاطلاع{" "}
              <span className="num">
                {read.date.slice(0, 5)} {read.clock}
              </span>
            </>
          ) : (
            <Bi ar="لم يطّلع بعد" en="Not read yet" />
          )}
        </p>
      </div>
      {!read && <IconButton label="حذف الملاحظة" icon={Trash2} danger disabled={busy} onClick={onRemove} />}
    </div>
  );
}
