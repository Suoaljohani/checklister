"use client";

import { useState } from "react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import { SHIFT_CODES, SHIFT_NAMES } from "@/lib/shifts";
import type { Checklist, Employee } from "@/lib/types";
import { MultiPick } from "../pickers";
import { DialogActions, Field, Group, Toggle } from "../ui";
import { api } from "../use-data";

export type StaffDraft = Partial<Employee> & { password?: string };

const SHIFTS = SHIFT_CODES.map((code) => ({
  value: code,
  label: (
    <>
      <span className="num font-bold">{code}</span> {SHIFT_NAMES[code].ar}
    </>
  ),
}));

export function StaffEditor({ initial, checklists, onClose, onSaved }: { initial: StaffDraft; checklists: Checklist[]; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const tracked = d.tracked_checklists ?? [];

  async function save() {
    setBusy(true);
    setError("");
    const body = { ...d, password: d.password || undefined };
    try {
      await (d.id ? api(`/api/admin/employees/${d.id}`, "PATCH", body) : api("/api/admin/employees", "POST", body));
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={d.id ? <Bi ar="تعديل الموظف" en="Edit employee" /> : <Bi ar="موظف جديد" en="New employee" />}
      footer={
        <DialogActions error={error}>
          <button className="btn btn-ghost tap" onClick={onClose}>
            <Bi ar="إلغاء" en="Cancel" />
          </button>
          <button className="btn btn-primary tap" onClick={save} disabled={busy}>
            {d.id ? <Bi ar="حفظ" en="Save" /> : <Bi ar="إضافة" en="Add" />}
          </button>
        </DialogActions>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field ar="الاسم بالإنجليزي" en="English name">
          <input className="field sm" dir="ltr" autoComplete="off" value={d.name ?? ""} onChange={(e) => setD({ ...d, name: e.target.value })} />
        </Field>
        <Field ar="الاسم بالعربي" en="Arabic name">
          <input className="field sm" dir="rtl" autoComplete="off" value={d.name_ar ?? ""} onChange={(e) => setD({ ...d, name_ar: e.target.value })} />
        </Field>
        <Field ar="الرقم الوظيفي" en="Employee no.">
          <input className="field sm num" inputMode="numeric" autoComplete="off" value={d.employee_no ?? ""} onChange={(e) => setD({ ...d, employee_no: e.target.value })} />
        </Field>
        <Field ar="المسمى الوظيفي" en="Job title, optional">
          <input className="field sm" dir="auto" value={d.job_title ?? ""} onChange={(e) => setD({ ...d, job_title: e.target.value })} />
        </Field>
        <Field
          ar={d.id ? "كلمة مرور جديدة" : "كلمة المرور"}
          en={d.id ? "New password" : "Password"}
          hint={d.id ? "اتركها فارغة لتبقى الكلمة الحالية." : "4 أحرف على الأقل."}
          className="sm:col-span-2"
        >
          <input className="field sm" dir="ltr" type="password" autoComplete="new-password" value={d.password ?? ""} onChange={(e) => setD({ ...d, password: e.target.value })} />
        </Field>
        <Group ar="الشفتات المسموحة" en="Allowed shifts" hint="للقوائم التي تُشيَّك حسب الشفتات فقط." className="sm:col-span-2">
          <MultiPick
            className="grid-cols-3"
            options={SHIFTS}
            value={d.allowed_shifts ?? SHIFT_CODES}
            onChange={(codes) => setD({ ...d, allowed_shifts: codes.length === SHIFT_CODES.length ? null : codes })}
          />
        </Group>
        <Group
          ar="القوائم المحسوبة في إحصائيته"
          en="Counted in their statistics"
          hint="للإحصائية فقط، ولا تمنع الموظف من أي تشييك. إذا لم تحدد شيئًا تُحسب كل القوائم."
          className="sm:col-span-2"
        >
          <ul className="cell scroll-thin max-h-64 overflow-y-auto bg-white/70 px-2 py-1">
            {checklists
              .filter((c) => c.active || tracked.includes(c.id))
              .map((c) => (
                <li key={c.id} className="border-t border-line first:border-t-0">
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 px-2 py-1.5">
                    <input
                      type="checkbox"
                      className="h-5 w-5 shrink-0"
                      checked={tracked.includes(c.id)}
                      onChange={(e) => setD({ ...d, tracked_checklists: e.target.checked ? [...tracked, c.id] : tracked.filter((id) => id !== c.id) })}
                    />
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="block text-[15px] font-semibold">{c.title_ar || c.title_en}</span>
                      {c.title_ar && (
                        <span lang="en" className="en block text-[13px] text-ink-2">
                          {c.title_en}
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              ))}
          </ul>
        </Group>
        <Toggle ar="الحساب مفعّل ويقدر يدخل" en="Can sign in" checked={d.active ?? true} onChange={(active) => setD({ ...d, active })} className="sm:col-span-2" />
      </div>
    </Modal>
  );
}
