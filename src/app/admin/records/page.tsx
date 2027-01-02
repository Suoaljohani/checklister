"use client";

import { useMemo, useState } from "react";
import { Camera, MessageSquareText, Pencil, Trash2 } from "lucide-react";
import { Modal } from "@/components/modal";
import { adminPhotos } from "@/lib/load-records";
import { records } from "@/lib/arabic";
import type { CheckNote, Checklist, Submission } from "@/lib/types";
import { currentMonth, cx, monthRange, recordShift, zoned } from "@/lib/utils";
import { useFeedback } from "../feedback";
import { Empty, IconButton, LoadError, MonthStep, Page, SearchField } from "../ui";
import { api, useData } from "../use-data";
import { EditDialog } from "./edit-dialog";
import { NoteDialog } from "./note-dialog";
import { Readings } from "./readings";

type Photo = { title: string; /** Undefined while it loads, empty when there is none. */ src?: string };

export default function RecordsPage() {
  const { ok, fail, confirm } = useFeedback();
  const { data: checklists } = useData<Checklist[]>("/api/admin/checklists");
  const { data: notes, reload: reloadNotes } = useData<CheckNote[]>("/api/admin/notes", 15_000);
  const [chk, setChk] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [allTime, setAllTime] = useState(false);
  const [q, setQ] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  // Signatures (~30 KB each) only for one checklist at a time; photos are opened one record at a time.
  const range = allTime ? null : monthRange(month);
  const query = `${chk ? `signatures=1&checklist=${chk}` : "signatures=0"}${range ? `&from=${range.from}&to=${range.to}` : ""}`;
  const { data, error, reload, setData } = useData<Submission[]>(`/api/admin/submissions?${query}`, 15_000);

  const [editing, setEditing] = useState<Submission | null>(null);
  const [noteFor, setNoteFor] = useState<Submission | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);

  const byId = useMemo(() => new Map(checklists?.map((c) => [c.id, c])), [checklists]);
  const notesOf = (id: string) => (notes ?? []).filter((n) => n.submission_id === id);
  const name = q.trim().toLowerCase();
  const rows = (data ?? []).filter((r) => (!flaggedOnly || r.flagged) && (!name || r.employee_name.toLowerCase().includes(name)));

  async function remove(r: Submission) {
    const sure = await confirm({
      title: "حذف السجل؟",
      body: (
        <>
          سيُحذف سجل <bdi className="font-bold text-ink">{r.employee_name}</bdi> نهائيًا، ولا يمكن استرجاعه.
        </>
      ),
      ar: "حذف",
      en: "Delete",
      danger: true,
    });
    if (!sure) return;
    try {
      await api(`/api/admin/submissions/${r.id}`, "DELETE");
      setData((all) => all?.filter((x) => x.id !== r.id) ?? null);
      ok("حُذف السجل", "Record deleted");
    } catch (e) {
      fail(e);
    }
  }

  async function openPhoto(r: Submission, key: string, label: string) {
    const title = `${label}، ${r.employee_name}`;
    setPhoto({ title });
    const src = (await adminPhotos(r.id).catch(() => ({}) as Record<string, string>))[key] ?? "";
    setPhoto((p) => (p?.title === title ? { title, src } : p));
  }

  return (
    <Page
      ar="السجلات"
      en="Records"
      status={
        <p className="text-[16px] font-semibold text-ink-2" role="status">
          {data && (
            <>
              <span className="num text-[22px] font-bold text-ink">{rows.length}</span> {records(rows.length)}
            </>
          )}
        </p>
      }
    >
      <div className="glass mb-6 grid gap-2.5 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-[1.2fr_1.1fr_1fr_auto]">
        <select className="field sm" value={chk} onChange={(e) => setChk(e.target.value)} aria-label="القائمة · Checklist">
          <option value="">كل القوائم · All checklists</option>
          {checklists?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title_en}
            </option>
          ))}
        </select>
        <MonthStep value={month} onChange={(m) => (setMonth(m), setAllTime(false))} className={cx(allTime && "opacity-55")} />
        <SearchField value={q} onChange={setQ} placeholder="ابحث باسم الموظف" />
        <div className="flex gap-2 [&>*]:flex-1 [&>*]:whitespace-nowrap">
          <button className="chip tap" aria-pressed={allTime} onClick={() => setAllTime(!allTime)}>
            كل الفترات
          </button>
          <button className="chip tap" aria-pressed={flaggedOnly} onClick={() => setFlaggedOnly(!flaggedOnly)}>
            فيها ملاحظة
          </button>
        </div>
      </div>

      {error && !data && <LoadError />}
      {!data && !error && <div className="skeleton h-96" />}
      {data && rows.length === 0 && <Empty ar="لا توجد سجلات هنا" en="No records for this filter" />}

      {byDay(rows).map(([day, list]) => (
        <DayGroup key={day} list={list}>
          {list.map((r) => {
            const c = byId.get(r.checklist_id);
            return (
              <RecordRow
                key={r.id}
                r={r}
                c={c}
                notes={notesOf(r.id)}
                signatures={!!chk}
                onPhoto={(key, label) => openPhoto(r, key, label)}
                onNote={() => setNoteFor(r)}
                onEdit={() => setEditing(r)}
                onRemove={() => remove(r)}
              />
            );
          })}
        </DayGroup>
      ))}

      <Modal open={!!photo} onClose={() => setPhoto(null)} title={<bdi>{photo?.title}</bdi>} wide>
        {photo?.src === undefined && <div className="skeleton h-[50dvh]" role="status" aria-label="جارٍ تحميل الصورة" />}
        {photo?.src === "" && <p className="p-10 text-center text-ink-2">لا توجد صورة لهذا السجل</p>}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the record */}
        {photo?.src && <img src={photo.src} alt={photo.title} className="petal-shape mx-auto max-h-[72dvh] w-auto [--r:24px]" />}
      </Modal>

      {noteFor && <NoteDialog sub={noteFor} title={byId.get(noteFor.checklist_id)?.title_en ?? ""} notes={notesOf(noteFor.id)} onClose={() => setNoteFor(null)} onChange={reloadNotes} />}
      {editing && (
        <EditDialog
          sub={editing}
          checklist={byId.get(editing.checklist_id)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
            ok("حُفظ السجل", "Record updated");
          }}
        />
      )}
    </Page>
  );
}

/** Newest first, as the server sends them, split where the date changes. */
function byDay(rows: Submission[]) {
  const days = new Map<string, Submission[]>();
  for (const r of rows) {
    const day = zoned(r.submitted_at).dayKey;
    const list = days.get(day);
    if (list) list.push(r);
    else days.set(day, [r]);
  }
  return [...days];
}

/** The date stays at the top of the screen while its records scroll under it. */
function DayGroup({ list, children }: { list: Submission[]; children: React.ReactNode }) {
  const z = zoned(list[0].submitted_at);
  return (
    <section className="lazy-group mb-7">
      <h2 className="sticky top-[calc(var(--safe-t)+62px)] z-20 w-fit lg:top-[92px]">
        <span className="glass-strong flex items-baseline gap-2.5 px-4 py-1.5 text-[15.5px] font-bold [--r:20px] [--tight:6px]">
          {z.dayAr} <span className="num text-[14.5px]">{z.date}</span>
          <span className="text-[14px] font-medium text-ink-2">
            <span className="num">{list.length}</span> {records(list.length)}
          </span>
        </span>
      </h2>
      <ul className="glass mt-2.5 px-4 sm:px-5">{children}</ul>
    </section>
  );
}

function RecordRow({
  r,
  c,
  notes,
  signatures,
  onPhoto,
  onNote,
  onEdit,
  onRemove,
}: {
  r: Submission;
  c?: Checklist;
  notes: CheckNote[];
  signatures: boolean;
  onPhoto: (key: string, label: string) => void;
  onNote: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const photos = c?.fields.filter((f) => f.photo && r.values[f.key] === true) ?? [];
  const unread = notes.some((n) => !n.read_at);
  return (
    <li className="grid grid-cols-[52px_minmax(0,1fr)] gap-x-3 gap-y-2.5 border-t border-line py-4 first:border-t-0 lg:grid-cols-[64px_minmax(0,1.1fr)_minmax(0,1.3fr)_auto] lg:items-center lg:gap-x-5">
      <p className="leading-tight">
        <span className="num block text-[16px] font-bold">{zoned(r.submitted_at).clock}</span>
        <span className="num text-[14px] font-bold text-sky" title="الشفت">
          {recordShift(r)}
        </span>
      </p>
      <div className="min-w-0 leading-snug">
        <p className="text-[16px] font-bold">
          <bdi>{r.employee_name}</bdi>
          {r.employee_no && <span className="num ms-2 text-[14px] font-medium text-ink-2">{r.employee_no}</span>}
        </p>
        <p className="text-[14.5px] text-ink-2">{c ? c.title_ar || c.title_en : "قائمة محذوفة"}</p>
        {c?.title_ar && (
          <p lang="en" className="en text-[13px] text-ink-2">
            {c.title_en}
          </p>
        )}
      </div>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {c && <Readings c={c} r={r} />}
          {photos.map((f) => (
            <button key={f.key} className="chip tap px-3! text-[13.5px]!" onClick={() => onPhoto(f.key, f.label_ar || f.label_en)}>
              <Camera className="h-4 w-4" /> الصورة
            </button>
          ))}
        </div>
        {r.note && (
          <p dir="auto" className="mt-1.5 line-clamp-2 text-[14px] text-ink-2">
            «{r.note}»
          </p>
        )}
      </div>
      <div className="col-span-2 flex items-center justify-between gap-3 lg:col-span-1 lg:justify-end">
        {r.signature ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data URL from the record
          <img src={r.signature} alt={`توقيع ${r.employee_name}`} className="cell h-11 w-28 bg-white! object-contain p-1" />
        ) : (
          <span className="text-[13.5px] text-ink-3 lg:hidden">{signatures ? "بلا توقيع" : "اختر قائمة لعرض التواقيع"}</span>
        )}
        <span className="flex gap-1.5">
          <IconButton label="ملاحظة للموظف" icon={MessageSquareText} onClick={onNote}>
            {notes.length > 0 && <span className={cx("absolute end-0.5 top-0.5 h-3 w-3 rounded-full ring-2 ring-white", unread ? "bg-[#c77700]" : "bg-green")} />}
          </IconButton>
          <IconButton label="تعديل السجل" icon={Pencil} onClick={onEdit} />
          <IconButton label="حذف السجل" icon={Trash2} danger onClick={onRemove} />
        </span>
      </div>
    </li>
  );
}
