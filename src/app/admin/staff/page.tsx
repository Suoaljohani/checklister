"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Bi } from "@/components/bi";
import type { Checklist, Employee } from "@/lib/types";
import { useFeedback } from "../feedback";
import { List, Row, RowMark } from "../list";
import { Empty, IconButton, LoadError, Page, SearchField, Toggle } from "../ui";
import { api, useData } from "../use-data";
import { StaffEditor, type StaffDraft } from "./editor";

/** The search field only earns its place once the list is longer than a screen. */
const SEARCH_FROM = 7;

export default function StaffPage() {
  const { ok, fail, confirm } = useFeedback();
  const { data, error, reload, setData } = useData<Employee[]>("/api/admin/employees");
  const { data: checklists } = useData<Checklist[]>("/api/admin/checklists");
  const [draft, setDraft] = useState<StaffDraft | null>(null);
  const [q, setQ] = useState("");

  const find = q.trim().toLowerCase();
  const rows = data?.filter((e) => !find || `${e.name} ${e.name_ar} ${e.employee_no} ${e.job_title}`.toLowerCase().includes(find));
  const active = data?.filter((e) => e.active).length ?? 0;

  async function setActive(e: Employee, on: boolean) {
    setData((all) => all?.map((x) => (x.id === e.id ? { ...x, active: on } : x)) ?? null);
    try {
      await api(`/api/admin/employees/${e.id}`, "PATCH", { active: on });
      if (on) ok("الحساب مفعّل", "Account turned on");
      else ok("الحساب موقوف", "Account turned off");
    } catch (x) {
      fail(x);
      reload();
    }
  }

  async function remove(e: Employee) {
    const sure = await confirm({
      title: "حذف الحساب؟",
      body: (
        <>
          سيُحذف حساب <bdi className="font-bold text-ink">{e.name}</bdi>، وتبقى سجلاته السابقة كما هي.
        </>
      ),
      ar: "حذف",
      en: "Delete",
      danger: true,
    });
    if (!sure) return;
    try {
      await api(`/api/admin/employees/${e.id}`, "DELETE");
      setData((all) => all?.filter((x) => x.id !== e.id) ?? null);
      ok("حُذف الحساب", "Account deleted");
    } catch (x) {
      fail(x);
    }
  }

  return (
    <Page
      ar="الموظفون"
      en="Staff accounts"
      actions={
        <button className="btn btn-primary tap" onClick={() => setDraft({ name: "", name_ar: "", employee_no: "", job_title: "", password: "", active: true })}>
          <Plus className="h-5 w-5" /> <Bi ar="موظف جديد" en="New" />
        </button>
      }
    >
      <div className="mb-5 grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
        {data && (
          <p className="max-w-[62ch] text-[15.5px] text-ink-2">
            {active > 0 ? (
              <>
                <span className="num font-bold text-ink">{active}</span> حساب مفعّل. يدخل الموظف برقمه الوظيفي وكلمة المرور، ويُسجَّل اسمه تلقائيًا.
              </>
            ) : (
              "لا توجد حسابات بعد، فيكتب الموظف اسمه بنفسه. بعد إضافة أول موظف يصبح الدخول بالحساب إلزاميًا للجميع."
            )}
          </p>
        )}
        {(data?.length ?? 0) >= SEARCH_FROM && <SearchField value={q} onChange={setQ} placeholder="ابحث بالاسم أو الرقم" />}
      </div>

      {error && !data && <LoadError />}
      {!data && !error && <div className="skeleton h-72" />}
      {rows?.length === 0 && (find ? <Empty ar="لا يوجد موظف بهذا الاسم أو الرقم" en="No match" /> : <Empty ar="أضف أول موظف" en="Add the first employee" />)}
      <List className="md:grid-cols-2">
        {rows?.map((e) => (
          <Row key={e.id} off={!e.active} className="p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <RowMark>{e.name.trim().slice(0, 1).toUpperCase()}</RowMark>
              <div data-dim className="min-w-0 flex-1 leading-snug">
                <p className="text-[16.5px] font-bold">
                  <bdi>{e.name}</bdi>
                </p>
                {e.name_ar && <p className="text-[14.5px] text-ink-2">{e.name_ar}</p>}
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[14px] text-ink-2">
                  <span className="num font-semibold text-ink">{e.employee_no}</span>
                  {e.job_title && <bdi>{e.job_title}</bdi>}
                  <span className="tag bg-blue/10 text-sky">{e.allowed_shifts?.length ? <span className="num">{e.allowed_shifts.join(" ")}</span> : "كل الشفتات"}</span>
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
              <Toggle ar={e.active ? "مفعّل" : "موقوف"} en={e.active ? "Active" : "Off"} checked={e.active} onChange={(on) => setActive(e, on)} />
              <span className="flex gap-1.5">
                <IconButton label={`تعديل حساب ${e.name}`} icon={Pencil} onClick={() => setDraft({ ...e, password: "" })} />
                <IconButton label={`حذف حساب ${e.name}`} icon={Trash2} danger onClick={() => remove(e)} />
              </span>
            </div>
          </Row>
        ))}
      </List>

      {draft && (
        <StaffEditor
          initial={draft}
          checklists={checklists ?? []}
          onClose={() => setDraft(null)}
          onSaved={() => {
            setDraft(null);
            reload();
            ok("حُفظ الحساب", "Account saved");
          }}
        />
      )}
    </Page>
  );
}
