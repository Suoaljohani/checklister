"use client";

import { useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "motion/react";
import { ChevronDown, GripVertical, Plus, Trash2 } from "lucide-react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";
import type { FieldType } from "@/lib/types";
import { cx } from "@/lib/utils";
import { Field } from "../ui";
import { blankField, type DraftField } from "./draft";

const TYPES: { value: FieldType; ar: string; en: string }[] = [
  { value: "number", ar: "رقم", en: "Number" },
  { value: "text", ar: "نص", en: "Text" },
  { value: "select", ar: "اختيارات", en: "Choice" },
  { value: "yesno", ar: "نعم أو لا", en: "Yes / No" },
  { value: "check", ar: "بند ✓ أو ✗", en: "Item" },
  { value: "heading", ar: "عنوان قسم", en: "Heading" },
];

/** What a closed row says about its field, such as "رقم، 2 إلى 8 °C". */
function summary(f: DraftField) {
  const type = TYPES.find((t) => t.value === f.type)!.ar;
  if (f.type !== "number" || (f.min ?? f.max) == null) return type;
  const range = [f.min != null && `من ${f.min}`, f.max != null && `إلى ${f.max}`].filter(Boolean).join(" ");
  return `${type}، ${range} ${f.unit ?? ""}`;
}

/** The fields staff fill in, in the order they will see them. */
export function FieldsEditor({ fields, onChange }: { fields: DraftField[]; onChange: (fields: DraftField[]) => void }) {
  // One field is open at a time. A checklist with a single field starts with it open.
  const [open, setOpen] = useState(fields.length === 1 ? fields[0].uid : null);
  const answers = fields.filter((f) => f.type !== "heading").length;

  function move(from: number, by: number) {
    const to = from + by;
    if (to < 0 || to >= fields.length) return;
    const next = [...fields];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  }

  function add() {
    const field = blankField();
    onChange([...fields, field]);
    setOpen(field.uid);
  }

  return (
    <div>
      <h3 className="section-title">
        <Bi ar="الحقول التي يعبئها الموظف" en="Fields" />
      </h3>
      <p className="hint mb-3">التاريخ واليوم والوقت والشفت والاسم والتوقيع تُضاف تلقائيًا.</p>
      <Reorder.Group axis="y" values={fields} onReorder={onChange} className="grid grid-cols-1 gap-2">
        {fields.map((f, i) => (
          <FieldRow
            key={f.uid}
            field={f}
            open={open === f.uid}
            onToggle={() => setOpen(open === f.uid ? null : f.uid)}
            // A checklist needs at least one field that can be answered.
            fixed={answers === 1 && f.type !== "heading"}
            onChange={(patch) => onChange(fields.map((x) => (x === f ? { ...x, ...patch } : x)))}
            onMove={(by) => move(i, by)}
            onRemove={() => onChange(fields.filter((x) => x !== f))}
          />
        ))}
      </Reorder.Group>
      <button type="button" className="btn btn-ghost tap mt-3 w-full" onClick={add}>
        <Plus className="h-5 w-5" /> <Bi ar="إضافة حقل" en="Add field" />
      </button>
    </div>
  );
}

type RowProps = {
  field: DraftField;
  open: boolean;
  fixed: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<DraftField>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
};

function FieldRow({ field: f, open, fixed, onToggle, onChange, onMove, onRemove }: RowProps) {
  const drag = useDragControls();

  const name = f.label_ar || f.label_en;

  function onKeyDown(e: React.KeyboardEvent) {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    onMove(by);
  }

  return (
    <Reorder.Item
      value={f}
      dragListener={false}
      dragControls={drag}
      transition={{ duration: 0.26, ease: EASE }}
      whileDrag={{ scale: 1.015, boxShadow: "0 26px 40px -22px rgba(8,41,74,.6)" }}
      className={cx("cell relative", f.type === "heading" ? "bg-sky/10" : "bg-white/80")}
    >
      <div className="flex items-center gap-1 p-1.5">
        {/* Only the handle drags, so the page still scrolls under a finger everywhere else. */}
        <button
          type="button"
          className="tap focus-ring grid h-11 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-ink-3 active:cursor-grabbing"
          onPointerDown={(e) => drag.start(e)}
          onKeyDown={onKeyDown}
          aria-label={`نقل الحقل ${name}، استخدم السهمين أو اسحب`}
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <button type="button" className="tap focus-ring flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-1.5 text-start" aria-expanded={open} onClick={onToggle}>
          <span className="min-w-0 flex-1 leading-snug">
            <bdi className={cx("block text-[15.5px] font-semibold", !open && "truncate", !name && "text-ink-2")}>{name || "حقل جديد"}</bdi>
            <span className="block text-[13.5px] text-ink-2">{summary(f)}</span>
          </span>
          <ChevronDown className={cx("h-5 w-5 shrink-0 text-blue transition-transform duration-200", open && "rotate-180")} />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="grid gap-2.5 border-t border-line p-3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Field ar="نوع الحقل" en="Type">
                  <select className="field sm" value={f.type} onChange={(e) => onChange({ type: e.target.value as FieldType })}>
                    {TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.ar} · {t.en}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field ar="الاسم بالعربي" en="Arabic">
                  <input className="field sm" dir="rtl" value={f.label_ar} onChange={(e) => onChange({ label_ar: e.target.value })} />
                </Field>
                <Field ar="الاسم بالإنجليزي" en="English">
                  <input className="field sm" dir="ltr" value={f.label_en} onChange={(e) => onChange({ label_en: e.target.value })} />
                </Field>
              </div>
              <Details field={f} onChange={onChange} />
              <div className="flex flex-wrap items-center gap-x-6">
                {f.type !== "heading" && <Box ar="مطلوب" en="Required" checked={f.required} onChange={(required) => onChange({ required })} />}
                {(f.type === "check" || f.type === "yesno") && <Box ar="يفتح الكاميرا ويرفق صورة" en="Photo" checked={!!f.photo} onChange={(photo) => onChange({ photo })} />}
                <button type="button" className="btn btn-danger btn-sm tap ms-auto" disabled={fixed} onClick={onRemove}>
                  <Trash2 className="h-[18px] w-[18px]" /> <Bi ar="حذف" en="Delete" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

/** What only one type of field needs. */
function Details({ field: f, onChange }: Pick<RowProps, "field" | "onChange">) {
  if (f.type === "number")
    return (
      <div className="grid grid-cols-3 gap-2">
        <Field ar="الوحدة" en="Unit">
          <input className="field sm" dir="ltr" value={f.unit ?? ""} onChange={(e) => onChange({ unit: e.target.value })} />
        </Field>
        <Field ar="أقل طبيعي" en="Min">
          <input className="field sm num" inputMode="decimal" value={f.min ?? ""} onChange={(e) => onChange({ min: e.target.value || null })} />
        </Field>
        <Field ar="أعلى طبيعي" en="Max">
          <input className="field sm num" inputMode="decimal" value={f.max ?? ""} onChange={(e) => onChange({ max: e.target.value || null })} />
        </Field>
      </div>
    );
  if (f.type === "select")
    return (
      <Field ar="الاختيارات" en="Separated by commas">
        <input className="field sm" dir="auto" value={f.options?.join(", ") ?? ""} onChange={(e) => onChange({ options: e.target.value.split(",").map((s) => s.trimStart()) })} />
      </Field>
    );
  if (f.type === "check")
    return (
      <Field ar="الكمية" en="Quantity, optional">
        <input className="field sm" dir="auto" placeholder="2 each" value={f.qty ?? ""} onChange={(e) => onChange({ qty: e.target.value })} />
      </Field>
    );
  return null;
}

function Box({ ar, en, checked, onChange }: { ar: string; en: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
      <input type="checkbox" className="h-5 w-5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <Bi ar={ar} en={en} />
    </label>
  );
}
