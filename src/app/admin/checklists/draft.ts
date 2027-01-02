import type { Template } from "@/lib/templates";
import type { Checklist, Field } from "@/lib/types";

/** While a limit is being typed it is text; the server turns it into a number. */
type Limit = string | number | null;

export type DraftField = Omit<Field, "min" | "max"> & { /** Stays the same while fields are renamed or moved. */ uid: string; min?: Limit; max?: Limit };
export type Draft = Omit<Checklist, "id" | "created_at" | "fields"> & { id?: string; fields: DraftField[] };

export const COLORS = ["#1691D0", "#2BAAE2", "#3AC0C3", "#04A67A", "#9ECC3B", "#283A83", "#7A5AF8", "#E9A23B", "#E0475B", "#51938B"] as const;

const uid = () => Math.random().toString(36).slice(2);

export const blankField = (): DraftField => ({ uid: uid(), key: "", label_en: "", label_ar: "", type: "number", unit: "°C", min: null, max: null, required: true });

export const blankDraft = (department_id: string, sort: number): Draft => ({
  department_id,
  title_en: "",
  title_ar: "",
  icon: "ClipboardCheck",
  color: COLORS[0],
  fields: [blankField()],
  range_note: "",
  footer_note: "Infection Prevention and Control Department",
  orientation: "portrait",
  sort,
  active: true,
});

export const toDraft = (c: Checklist): Draft => ({ ...c, fields: c.fields.map((f) => ({ ...f, uid: f.key })) });

export const fromTemplate = (d: Draft, t: Template): Draft => ({
  ...d,
  title_en: t.title_en,
  title_ar: t.title_ar,
  icon: t.icon,
  color: t.color,
  range_note: t.range_note,
  orientation: t.orientation,
  fields: t.fields.map((f) => ({ ...f, options: f.options && [...f.options], uid: uid() })),
});

/** What the server stores: the same, without the editor's own keys. */
export const toBody = (d: Draft) => ({ ...d, layout: d.layout ?? null, fields: d.fields.map((f) => ({ ...f, uid: undefined })) });
