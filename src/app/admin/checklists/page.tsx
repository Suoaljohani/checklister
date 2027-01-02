"use client";

import { useState } from "react";
import { Plus, Printer } from "lucide-react";
import { Bi } from "@/components/bi";
import type { Checklist, Department } from "@/lib/types";
import { useFeedback } from "../feedback";
import { List } from "../list";
import { Empty, LoadError, Page } from "../ui";
import { api, useData } from "../use-data";
import { ChecklistRow } from "./checklist-row";
import { blankDraft, toDraft, type Draft } from "./draft";
import { ChecklistEditor } from "./editor";
import type { QrKind } from "./qr-card";
import { QrDialog } from "./qr-dialog";
import { SheetDialog } from "./sheet-dialog";

type Group = { id: string; department?: Department; list: Checklist[] };

/** The checklists under their departments, as staff find them. */
function byDepartment(checklists: Checklist[], departments: Department[]): Group[] {
  const known = new Set(departments.map((d) => d.id));
  return [
    ...departments.map((d) => ({ id: d.id, department: d, list: checklists.filter((c) => c.department_id === d.id) })),
    { id: "none", list: checklists.filter((c) => !known.has(c.department_id)) },
  ].filter((g) => g.list.length);
}

export default function ChecklistsPage() {
  const { ok, fail, confirm } = useFeedback();
  const { data, error, reload, setData } = useData<Checklist[]>("/api/admin/checklists");
  const { data: departments } = useData<Department[]>("/api/admin/departments");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [qr, setQr] = useState<{ c: Checklist; kind: QrKind } | null>(null);
  const [sheet, setSheet] = useState(false);

  /** Shows the change at once, and takes it back if the server refuses. */
  async function change(c: Checklist, patch: Partial<Checklist>, done: [ar: string, en: string]) {
    setData((all) => all?.map((x) => (x.id === c.id ? { ...x, ...patch } : x)) ?? null);
    try {
      await api(`/api/admin/checklists/${c.id}`, "PATCH", patch);
      ok(...done);
    } catch (e) {
      fail(e);
      reload();
    }
  }

  const show = (c: Checklist) => change(c, { active: !c.active }, c.active ? ["القائمة مخفية عن الموظفين", "Hidden from staff"] : ["القائمة ظاهرة للموظفين", "Visible to staff"]);

  async function lock(c: Checklist) {
    const sure = await confirm(
      c.locked
        ? { title: "فتح قفل القائمة؟", body: "يفتحها الموظفون بدون كتابة كلمة المرور.", ar: "فتح القفل", en: "Unlock" }
        : { title: "قفل القائمة؟", body: "يكتب الموظف كلمة مرور حسابه كل مرة يفتحها.", ar: "قفل", en: "Lock" },
    );
    if (sure) change(c, { locked: !c.locked }, c.locked ? ["القائمة مفتوحة", "Unlocked"] : ["القائمة مقفلة", "Locked"]);
  }

  async function remove(c: Checklist) {
    const sure = await confirm({
      title: "حذف القائمة؟",
      body: (
        <>
          ستُحذف <bdi className="font-bold text-ink">{c.title_ar || c.title_en}</bdi> وكل سجلاتها نهائيًا. لإخفائها فقط استخدم «إخفاء».
        </>
      ),
      ar: "حذف",
      en: "Delete",
      danger: true,
    });
    if (!sure) return;
    try {
      await api(`/api/admin/checklists/${c.id}`, "DELETE");
      setData((all) => all?.filter((x) => x.id !== c.id) ?? null);
      ok("حُذفت القائمة", "Checklist deleted");
    } catch (e) {
      fail(e);
    }
  }

  /** Trades places with the neighbour inside the same department. */
  async function move(c: Checklist, neighbour: Checklist) {
    if (!data) return;
    const next = data.map((x) => (x.id === c.id ? neighbour : x.id === neighbour.id ? c : x));
    setData(next);
    try {
      await Promise.all(next.map((x, i) => (x.sort === i + 1 ? null : api(`/api/admin/checklists/${x.id}`, "PATCH", { sort: i + 1 }))));
    } catch (e) {
      fail(e);
    }
    reload();
  }

  return (
    <Page
      ar="القوائم"
      en="Checklists"
      actions={
        <>
          <button className="btn btn-ghost tap" onClick={() => setSheet(true)} disabled={!data?.length || !departments}>
            <Printer className="h-5 w-5" /> <Bi ar="كل الرموز" en="QR codes" />
          </button>
          <button className="btn btn-primary tap" onClick={() => setDraft(blankDraft(departments?.[0]?.id ?? "", (data?.length ?? 0) + 1))} disabled={!data || !departments?.length}>
            <Plus className="h-5 w-5" /> <Bi ar="قائمة جديدة" en="New" />
          </button>
        </>
      }
    >
      {error && !data && <LoadError />}
      {(!data || !departments) && !error && <div className="skeleton h-96" />}
      {data?.length === 0 && <Empty ar="أضف أول قائمة" en="Add the first checklist" />}
      <div className="grid grid-cols-1 gap-8">
        {data &&
          departments &&
          byDepartment(data, departments).map(({ id, department, list }) => (
            <section key={id} className="lazy-group">
              <h2 className="section-title mb-3">
                <Bi ar={department ? department.name_ar || department.name_en : "بدون قسم"} en={department?.name_ar ? department.name_en : ""} className="justify-start!" />
              </h2>
              <List className="xl:grid-cols-2">
                {list.map((c, i) => (
                  <ChecklistRow
                    key={c.id}
                    c={c}
                    first={i === 0}
                    last={i === list.length - 1}
                    onMove={(by) => move(c, list[i + by])}
                    onQr={(kind) => setQr({ c, kind })}
                    onEdit={() => setDraft(toDraft(c))}
                    onLock={() => lock(c)}
                    onShow={() => show(c)}
                    onRemove={() => remove(c)}
                  />
                ))}
              </List>
            </section>
          ))}
      </div>

      {sheet && data && departments && <SheetDialog checklists={data} departments={departments} onClose={() => setSheet(false)} />}
      {qr && <QrDialog checklist={qr.c} kind={qr.kind} department={departments?.find((d) => d.id === qr.c.department_id)} onClose={() => setQr(null)} />}
      {draft && (
        <ChecklistEditor
          initial={draft}
          departments={departments ?? []}
          onClose={() => setDraft(null)}
          onSaved={() => {
            setDraft(null);
            reload();
            ok("حُفظت القائمة", "Checklist saved");
          }}
        />
      )}
    </Page>
  );
}
