"use client";

import { useState } from "react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import type { Checklist, Field as ChecklistField, FieldValue, Submission } from "@/lib/types";
import { DialogActions, Field } from "../ui";
import { api } from "../use-data";

/** Corrects the values of a record. Its time and signature stay as they were. */
export function EditDialog({ sub, checklist, onClose, onSaved }: { sub: Submission; checklist?: Checklist; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ employee_name: sub.employee_name, employee_no: sub.employee_no, note: sub.note, values: sub.values });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const setValue = (key: string, v: FieldValue) => setForm({ ...form, values: { ...form.values, [key]: v } });

  async function save() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/submissions/${sub.id}`, "PATCH", form);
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
      title={<Bi ar="تعديل السجل" en="Edit record" />}
      footer={
        <DialogActions error={error}>
          <button className="btn btn-ghost tap" onClick={onClose}>
            <Bi ar="إلغاء" en="Cancel" />
          </button>
          <button className="btn btn-primary tap" onClick={save} disabled={busy}>
            <Bi ar="حفظ" en="Save" />
          </button>
        </DialogActions>
      }
    >
      <div className="flex flex-col gap-4">
        {checklist?.fields.map((f) =>
          f.type === "heading" ? (
            <h3 key={f.key} className="section-title pt-2">
              <Bi ar={f.label_ar || f.label_en} en={f.label_ar ? f.label_en : ""} />
            </h3>
          ) : (
            <Field key={f.key} ar={f.label_ar || f.label_en} en={[f.label_ar && f.label_en, f.unit && `(${f.unit})`].filter(Boolean).join(" ")}>
              <ValueInput field={f} value={form.values[f.key]} onChange={(v) => setValue(f.key, v)} />
            </Field>
          ),
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field ar="اسم الموظف" en="Staff name">
            <input className="field sm" dir="auto" value={form.employee_name} onChange={(e) => setForm({ ...form, employee_name: e.target.value })} />
          </Field>
          <Field ar="الرقم الوظيفي" en="Employee no.">
            <input className="field sm num" inputMode="numeric" value={form.employee_no} onChange={(e) => setForm({ ...form, employee_no: e.target.value })} />
          </Field>
        </div>
        <Field ar="ملاحظة" en="Note" hint="لا يمكن تغيير التاريخ والوقت والتوقيع، ليبقى السجل موثوقًا.">
          <textarea className="field" dir="auto" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}

function ValueInput({ field, value, onChange }: { field: ChecklistField; value: FieldValue | undefined; onChange: (v: FieldValue) => void }) {
  if (field.type === "yesno" || field.type === "check") {
    const [yes, no] = field.type === "check" ? ["✓ متوفر · Available", "✗ ناقص · Missing"] : ["نعم · Yes", "لا · No"];
    return (
      <select className="field sm" value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : e.target.value === "true")}>
        <option value="">—</option>
        <option value="true">{yes}</option>
        <option value="false">{no}</option>
      </select>
    );
  }
  const number = field.type === "number";
  return <input className={number ? "field sm num" : "field sm"} dir={number ? "ltr" : "auto"} inputMode={number ? "decimal" : undefined} value={(value as string | number | null) ?? ""} onChange={(e) => onChange(e.target.value)} />;
}
