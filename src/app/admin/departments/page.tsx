"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Bi } from "@/components/bi";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/modal";
import type { Department } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { useFeedback } from "../feedback";
import { List, Row, RowMark } from "../list";
import { IconPicker } from "../pickers";
import { DialogActions, Empty, Field, Group, IconButton, LoadError, Page, Toggle } from "../ui";
import { api, useData } from "../use-data";

type Draft = Partial<Department>;

const LINK_MAX = 30;

export default function DepartmentsPage() {
  const { ok, fail, confirm } = useFeedback();
  const { data, error, reload, setData } = useData<Department[]>("/api/admin/departments");
  const [draft, setDraft] = useState<Draft | null>(null);

  async function setActive(d: Department, active: boolean) {
    setData((all) => all?.map((x) => (x.id === d.id ? { ...x, active } : x)) ?? null);
    try {
      await api(`/api/admin/departments/${d.id}`, "PATCH", { active });
      if (active) ok("القسم ظاهر للموظفين", "Visible to staff");
      else ok("القسم مخفي عن الموظفين", "Hidden from staff");
    } catch (e) {
      fail(e);
      reload();
    }
  }

  async function remove(d: Department) {
    const sure = await confirm({
      title: "حذف القسم؟",
      body: (
        <>
          سيُحذف <bdi className="font-bold text-ink">{d.name_ar || d.name_en}</bdi> وقوائمه وكل سجلاتها نهائيًا. لإخفائه فقط استخدم زر الظهور.
        </>
      ),
      ar: "حذف",
      en: "Delete",
      danger: true,
    });
    if (!sure) return;
    try {
      await api(`/api/admin/departments/${d.id}`, "DELETE");
      setData((all) => all?.filter((x) => x.id !== d.id) ?? null);
      ok("حُذف القسم", "Department deleted");
    } catch (e) {
      fail(e);
    }
  }

  return (
    <Page
      ar="الأقسام"
      en="Departments"
      actions={
        <button className="btn btn-primary tap" disabled={!data} onClick={() => setDraft({ name_en: "", name_ar: "", slug: "", icon: "Building2", sort: (data?.length ?? 0) + 1, active: true })}>
          <Plus className="h-5 w-5" /> <Bi ar="قسم جديد" en="New" />
        </button>
      }
    >
      {error && !data && <LoadError />}
      {!data && !error && <div className="skeleton h-72" />}
      {data?.length === 0 && <Empty ar="أضف أول قسم" en="Add the first department" />}
      <List className="md:grid-cols-2">
        {data?.map((d) => (
          <Row key={d.id} off={!d.active} className="p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <RowMark>
                <Icon name={d.icon} className="h-6 w-6" strokeWidth={1.8} />
              </RowMark>
              <div data-dim className="min-w-0 flex-1 leading-snug">
                <p className="text-[16.5px] font-bold">{d.name_ar || d.name_en}</p>
                {d.name_ar && (
                  <p lang="en" className="en text-[14px] text-ink-2">
                    {d.name_en}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
              <Toggle ar={d.active ? "ظاهر" : "مخفي"} en={d.active ? "Visible" : "Hidden"} checked={d.active} onChange={(on) => setActive(d, on)} />
              <span className="flex gap-1.5">
                <Link href={`/d/${d.slug}`} target="_blank" className="btn btn-ghost btn-sm btn-icon tap" aria-label={`فتح صفحة ${d.name_ar || d.name_en}`} title="فتح صفحة القسم">
                  <ExternalLink className="h-[19px] w-[19px] -scale-x-100" strokeWidth={1.9} />
                </Link>
                <IconButton label="تعديل القسم" icon={Pencil} onClick={() => setDraft(d)} />
                <IconButton label="حذف القسم" icon={Trash2} danger onClick={() => remove(d)} />
              </span>
            </div>
          </Row>
        ))}
      </List>

      {draft && (
        <Editor
          initial={draft}
          onClose={() => setDraft(null)}
          onSaved={() => {
            setDraft(null);
            reload();
            ok("حُفظ القسم", "Department saved");
          }}
        />
      )}
    </Page>
  );
}

function Editor({ initial, onClose, onSaved }: { initial: Draft; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await (d.id ? api(`/api/admin/departments/${d.id}`, "PATCH", d) : api("/api/admin/departments", "POST", d));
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
      title={d.id ? <Bi ar="تعديل القسم" en="Edit department" /> : <Bi ar="قسم جديد" en="New department" />}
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
      <div className="grid gap-4">
        <Field ar="الاسم بالعربي" en="Arabic name">
          <input className="field sm" dir="rtl" value={d.name_ar ?? ""} onChange={(e) => setD({ ...d, name_ar: e.target.value })} />
        </Field>
        <Field ar="الاسم بالإنجليزي" en="English name">
          <input
            className="field sm"
            dir="ltr"
            value={d.name_en ?? ""}
            // A new department gets its link from its name. An old one keeps it: the link is printed on QR codes.
            onChange={(e) => setD({ ...d, name_en: e.target.value, slug: d.id ? d.slug : slugify(e.target.value).slice(0, LINK_MAX) })}
          />
        </Field>
        <Field ar="اسم الرابط" en="Link name" hint="بحروف إنجليزية أو أرقام.">
          <span className="flex items-center gap-2" dir="ltr">
            <span className="num text-ink-2">/d/</span>
            <input className="field sm num" autoCapitalize="none" autoCorrect="off" value={d.slug ?? ""} onChange={(e) => setD({ ...d, slug: e.target.value })} />
          </span>
        </Field>
        <Group ar="الأيقونة" en="Icon">
          <IconPicker value={d.icon} onChange={(icon) => setD({ ...d, icon })} />
        </Group>
      </div>
    </Modal>
  );
}
