"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileSpreadsheet, FileText, FileType2, LoaderCircle, type LucideIcon } from "lucide-react";
import { noun, records } from "@/lib/arabic";
import { Bi } from "@/components/bi";
import { PAGE, ReportPage, reportPages, type ReportInput } from "@/components/paper-form";
import type { Checklist, Department, Settings } from "@/lib/types";
import { currentMonth } from "@/lib/utils";
import { useFeedback } from "../feedback";
import { Field, Group, LoadError, MonthStep, Page } from "../ui";
import { useData } from "../use-data";
import { useReport } from "./use-report";

const FORMATS = [
  { kind: "pdf", name: "PDF", ar: "النموذج الورقي", icon: FileText },
  { kind: "xlsx", name: "Excel", ar: "جدول", icon: FileSpreadsheet },
  { kind: "docx", name: "Word", ar: "مستند", icon: FileType2 },
] as const;
type Format = (typeof FORMATS)[number]["kind"];

export default function ReportsPage() {
  const { ok, fail } = useFeedback();
  const { data: checklists } = useData<Checklist[]>("/api/admin/checklists");
  const { data: departments } = useData<Department[]>("/api/admin/departments");
  const { data: settings } = useData<Settings>("/api/admin/settings");
  const [picked, setPicked] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [busy, setBusy] = useState<Format | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const checklist = checklists?.find((c) => c.id === picked) ?? checklists?.[0];
  const { rows, photos, error } = useReport(checklist, month);
  const input = useMemo<ReportInput | null>(
    () => (checklist && settings && rows ? { checklist, department: departments?.find((d) => d.id === checklist.department_id), settings, month, rows } : null),
    [checklist, settings, rows, departments, month],
  );
  const pages = useMemo(() => (input ? reportPages(input) : []), [input]);

  async function download(kind: Format, name: string) {
    if (!input) return;
    setBusy(kind);
    try {
      const files = await import("@/lib/exporters");
      if (kind === "pdf") await files.exportPdf(input, pageRefs.current.slice(0, pages.length).filter((el) => el !== null));
      if (kind === "xlsx") await files.exportExcel(input);
      if (kind === "docx") await files.exportWord(input);
      ok(`تم تنزيل ملف ${name}`, `${name} file downloaded`);
    } catch (e) {
      console.error(e);
      fail("تعذّر التصدير، حاول مرة أخرى");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Page ar="التصدير" en="Export a month of records">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-7">
        <div className="glass grid gap-4 self-start p-5 lg:sticky lg:top-24">
          <Field ar="القائمة" en="Checklist">
            <select className="field sm" value={checklist?.id ?? ""} onChange={(e) => setPicked(e.target.value)}>
              {checklists?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title_en}
                </option>
              ))}
            </select>
          </Field>
          <Group ar="الشهر" en="Month">
            <MonthStep value={month} onChange={setMonth} />
          </Group>
          <Group ar="تنزيل الملف" en="Download">
            <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
              {FORMATS.map((f) => (
                <FormatButton
                  key={f.kind}
                  {...f}
                  busy={busy === f.kind}
                  // The PDF prints the photos, so it waits until all of them have arrived.
                  disabled={!input || !!busy || (f.kind === "pdf" && !!photos)}
                  onClick={() => download(f.kind, f.name)}
                />
              ))}
            </div>
          </Group>
          <p className="text-[14.5px] text-ink-2" role="status">
            {photos ? (
              <>
                تحميل الصور{" "}
                <span className="num font-bold" dir="ltr">
                  {photos.done}/{photos.of}
                </span>
              </>
            ) : input ? (
              <>
                <span className="num font-bold text-ink">{input.rows.length}</span> {records(input.rows.length)} في <span className="num font-bold text-ink">{pages.length}</span> {noun(pages.length, "صفحة", "صفحات", "صفحة")}
              </>
            ) : error ? null : (
              "جارٍ التحميل"
            )}
          </p>
        </div>

        <section aria-label="معاينة ملف PDF">
          {error && <LoadError>تعذّر تحميل هذا الشهر</LoadError>}
          {!input && !error && <div className="skeleton h-[70dvh]" />}
          {input && <Preview key={`${checklist?.id}-${month}`} input={input} pages={pages} pageRefs={pageRefs} />}
        </section>
      </div>
    </Page>
  );
}

function FormatButton({ name, ar, icon: Icon, busy, disabled, onClick }: { name: string; ar: string; icon: LucideIcon; busy: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={disabled} className="btn btn-ghost tap px-3 max-lg:min-h-[74px] max-lg:flex-col max-lg:gap-1 lg:justify-start lg:px-4">
      {busy ? <LoaderCircle className="h-5 w-5 animate-spin text-blue" /> : <Icon className="h-5 w-5 text-blue" strokeWidth={1.9} />}
      <Bi ar={<span lang="en">{name}</span>} en="" />
      <span className="text-[13px] font-medium text-ink-2">{ar}</span>
    </button>
  );
}

/** The pages exactly as they will be printed, scaled to the space there is. Paper reads left to right. */
function Preview({ input, pages, pageRefs }: { input: ReportInput; pages: ReturnType<typeof reportPages>; pageRefs: React.RefObject<(HTMLDivElement | null)[]> }) {
  const holder = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const paper = PAGE[input.checklist.orientation];

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / paper.w)));
    watch.observe(el);
    return () => watch.disconnect();
  }, [paper.w]);

  return (
    <div ref={holder} dir="ltr" className="flex flex-col items-center gap-6">
      {pages.map((page, i) => (
        <div
          key={i}
          className="scroll-in overflow-hidden rounded-[6px] bg-white shadow-[0_34px_60px_-30px_rgba(8,41,74,.55),0_2px_8px_-2px_rgba(8,41,74,.2)]"
          style={{ width: paper.w * scale, height: paper.h * scale }}
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: paper.w, height: paper.h }}>
            <ReportPage
              ref={(el) => {
                pageRefs.current[i] = el;
              }}
              {...input}
              page={page}
              index={i}
              total={pages.length}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
