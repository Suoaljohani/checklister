"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Bi } from "@/components/bi";
import { Choice } from "@/components/choice";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/modal";
import { TEMPLATES } from "@/lib/templates";
import type { Department } from "@/lib/types";
import { IconPicker, Swatches } from "../pickers";
import { DialogActions, Field, Group, Toggle } from "../ui";
import { api } from "../use-data";
import { COLORS, fromTemplate, toBody, type Draft } from "./draft";
import { FieldsEditor } from "./fields-editor";
import { ShiftSettings } from "./shift-settings";

const ORIENTATIONS = [
  { value: "portrait", ar: "طولي", en: "Portrait" },
  { value: "landscape", ar: "عرضي", en: "Landscape" },
] as const;
const LAYOUTS = [
  { value: "auto", ar: "تلقائي", en: "Automatic" },
  { value: "table", ar: "صف لكل تشييك", en: "Rows" },
  { value: "grid", ar: "شبكة بنود", en: "Paper grid" },
] as const;

export function ChecklistEditor({ initial, departments, onClose, onSaved }: { initial: Draft; departments: Department[]; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState(initial);
  const [template, setTemplate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const patch = (change: Partial<Draft>) => setD((now) => ({ ...now, ...change }));

  async function save() {
    setBusy(true);
    setError("");
    try {
      await (d.id ? api(`/api/admin/checklists/${d.id}`, "PATCH", toBody(d)) : api("/api/admin/checklists", "POST", toBody(d)));
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={d.id ? <Bi ar="تعديل القائمة" en="Edit checklist" /> : <Bi ar="قائمة جديدة" en="New checklist" />}
      footer={
        <DialogActions error={error}>
          <button className="btn btn-ghost tap" onClick={onClose}>
            <Bi ar="إلغاء" en="Cancel" />
          </button>
          <button className="btn btn-primary tap" onClick={save} disabled={busy}>
            {d.id ? <Bi ar="حفظ" en="Save" /> : <Bi ar="إنشاء" en="Create" />}
          </button>
        </DialogActions>
      }
    >
      <div className="grid gap-5">
        {!d.id && (
          <Group ar="ابدأ من قالب" en="Start from a template" hint="يعبئ العنوان والحقول والحدود الطبيعية، وكل شيء قابل للتعديل. تأكد أن الحدود مطابقة لسياسة المستشفى.">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="chip tap" aria-pressed={!template} onClick={() => (setTemplate(""), setD(initial))}>
                <Plus className="h-4 w-4" /> فارغة
              </button>
              {TEMPLATES.map((t) => (
                <button key={t.name} type="button" className="chip tap" aria-pressed={template === t.name} onClick={() => (setTemplate(t.name), setD(fromTemplate(d, t)))}>
                  <Icon name={t.icon} className="h-4 w-4" /> <bdi>{t.name}</bdi>
                </button>
              ))}
            </div>
          </Group>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field ar="العنوان بالعربي" en="Arabic title">
            <input className="field sm" dir="rtl" value={d.title_ar} onChange={(e) => patch({ title_ar: e.target.value })} />
          </Field>
          <Field ar="العنوان بالإنجليزي" en="English title">
            <input className="field sm" dir="ltr" value={d.title_en} onChange={(e) => patch({ title_en: e.target.value })} />
          </Field>
          <Field ar="القسم" en="Department" className="sm:col-span-2">
            <select className="field sm" value={d.department_id} onChange={(e) => patch({ department_id: e.target.value })}>
              {departments.map((x) => (
                <option key={x.id} value={x.id}>
                  {[x.name_ar, x.name_en].filter(Boolean).join(" · ")}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <FieldsEditor fields={d.fields} onChange={(fields) => patch({ fields })} />

        <Toggle
          ar="القائمة مقفلة"
          en="Locked"
          hint="يكتب الموظف كلمة مرور حسابه كل مرة يفتحها. تحتاج حسابات موظفين."
          checked={!!d.locked}
          onChange={(locked) => patch({ locked })}
          className="cell bg-white/70 px-4 py-3"
        />
        <ShiftSettings d={d} onChange={patch} />

        <h3 className="section-title -mb-2">
          <Bi ar="الملف المطبوع" en="Printed report" />
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Group ar="اتجاه الصفحة" en="Page">
            <Choice label="اتجاه الصفحة" options={[...ORIENTATIONS]} value={d.orientation} onChange={(orientation) => patch({ orientation })} />
          </Group>
          <Group ar="شكل الجدول" en="Layout">
            <Choice label="شكل الجدول" options={[...LAYOUTS]} value={d.layout ?? "auto"} onChange={(v) => patch({ layout: v === "auto" ? null : v })} />
          </Group>
          <Field ar="ملاحظة الحدود الطبيعية" en="Under the table">
            <input className="field sm" dir="auto" placeholder="NORMAL RANGE: 2°C TO 8°C" value={d.range_note} onChange={(e) => patch({ range_note: e.target.value })} />
          </Field>
          <Field ar="التذييل" en="Footer">
            <input className="field sm" dir="auto" value={d.footer_note} onChange={(e) => patch({ footer_note: e.target.value })} />
          </Field>
        </div>

        <Group ar="الأيقونة" en="Icon">
          <IconPicker value={d.icon} onChange={(icon) => patch({ icon })} />
        </Group>
        <Group ar="لون بطاقة الرمز" en="QR card colour">
          <Swatches colors={COLORS} value={d.color} onChange={(color) => patch({ color })} />
        </Group>
      </div>
    </Modal>
  );
}
