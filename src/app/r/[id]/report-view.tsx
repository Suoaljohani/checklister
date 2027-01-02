"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Download, ExternalLink, LoaderCircle, RefreshCw } from "lucide-react";
import { Bi } from "@/components/bi";
import { HospitalBadge } from "@/components/brand";
import { Icon } from "@/components/icon";
import { ReportPage, reportPages, type ReportInput } from "@/components/paper-form";
import { counted } from "@/lib/arabic";
import { addPhotos, needsPhotos } from "@/lib/load-records";
import { errorText } from "@/lib/messages";
import { currentMonth, cx, zoned } from "@/lib/utils";

type Data = ReportInput & { generated_at: string };

/** Opened from a checklist's "latest report" QR code: the month's paper report, up to the moment of scanning. */
export function ReportView() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const token = sp.get("t") ?? "";
  const month = sp.get("month") ?? "";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [pngs, setPngs] = useState<string[]>([]);
  const [pdf, setPdf] = useState<{ url: string; name: string } | null>(null);
  const [nonce, setNonce] = useState(0);
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    const q = new URLSearchParams({ t: token, ...(month ? { month } : {}) });
    fetch(`/api/public/report/${encodeURIComponent(id)}?${q}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(errorText(j.error, "تعذّر تحميل التقرير · Could not load the report"));
        // Photos come one record at a time (a month of them is too big for one response).
        const targets = needsPhotos(j.checklist, j.rows);
        if (targets.length)
          j.rows = await addPhotos(j.rows, targets, async (sub) => {
            const pr = await fetch(`/api/public/report/${encodeURIComponent(id)}/photos?${new URLSearchParams({ t: token, sub })}`);
            return pr.ok ? ((await pr.json()).photos ?? {}) : {};
          });
        if (live) {
          setPngs([]);
          setPdf(null);
          setData(j);
        }
      })
      .catch((e) => live && setError((e as Error).message));
    return () => {
      live = false;
    };
  }, [id, token, month, nonce]);

  const pages = useMemo(() => (data ? reportPages(data) : []), [data]);

  // Once the paper pages are in the DOM, snapshot them and build the PDF.
  useEffect(() => {
    if (!data || !pages.length) return;
    let live = true;
    (async () => {
      await document.fonts?.ready;
      const els = Array.from(holder.current?.children ?? []) as HTMLElement[];
      await Promise.all(Array.from(holder.current?.querySelectorAll("img") ?? []).map((i) => i.decode().catch(() => {})));
      const ex = await import("@/lib/exporters");
      const shots = await ex.pagesToPng(els, 2);
      if (!live) return;
      setPngs(shots);
      const blob = await ex.buildPdf(data, shots);
      if (live) setPdf({ url: URL.createObjectURL(blob), name: ex.pdfName(data) });
    })().catch(() => live && setError("تعذّر تجهيز الملف · Could not build the PDF"));
    return () => {
      live = false;
    };
  }, [data, pages]);

  useEffect(() => () => void (pdf && URL.revokeObjectURL(pdf.url)), [pdf]);

  function refresh() {
    setError("");
    setNonce((n) => n + 1);
  }

  const c = data?.checklist;
  const department = data?.department;
  const at = data ? zoned(data.generated_at) : null;
  const ym = data?.month ?? (month || currentMonth());
  const missed = data?.rows.filter((r) => r.missed).length ?? 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-4">
        <HospitalBadge />
      </header>

      {error ? (
        <main className="glass mt-4 p-7">
          <h1 className="text-[20px] font-bold leading-snug">{error}</h1>
          <p className="mt-2 text-ink-2">تأكد من الاتصال، وأن الرمز المطبوع حديث.</p>
          <button className="btn btn-primary tap mt-5" onClick={refresh}>
            <RefreshCw className="h-5 w-5" /> <Bi ar="حاول مرة أخرى" en="Try again" />
          </button>
        </main>
      ) : (
        <main>
          <section className="glass p-5 sm:p-6">
            {c && data ? (
              <div className="flex items-start gap-4">
                <span className="petal-shape grid h-14 w-14 shrink-0 place-items-center bg-white/80 text-blue [--r:22px] [--tight:7px]">
                  <Icon name={c.icon} className="h-7 w-7" />
                </span>
                <div className="min-w-0 flex-1">
                  <h1 className="text-[clamp(20px,5.6vw,26px)] font-bold leading-[1.4] [text-wrap:balance]">{c.title_ar.trim() || c.title_en}</h1>
                  {c.title_ar.trim() && (
                    <p lang="en" className="en text-[15px] leading-snug text-ink-2">
                      {c.title_en}
                    </p>
                  )}
                  <p className="mt-2 text-[15px] text-ink-2">
                    {department && (department.name_ar.trim() || department.name_en)}
                    {"، "}
                    {counted(data.rows.length - missed, "سجل واحد", "سجلان", "سجلات", "سجل")}
                    {missed > 0 && ` و${counted(missed, "فترة فائتة", "فترتان فائتتان", "فترات فائتة", "فترة فائتة")}`}
                  </p>
                  {at && (
                    <p className="text-[14px] text-ink-2">
                      آخر تحديث <span className="num">{at.date}</span> الساعة <span className="num">{at.clock}</span>
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="skeleton h-24" role="status" aria-label="جارٍ التحميل" />
            )}
          </section>

          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2.5 sm:grid-cols-[1fr_auto_auto_auto]">
            <a className={cx("btn btn-primary tap", !pdf && "pointer-events-none opacity-60")} href={pdf?.url} target="_blank" rel="noreferrer" aria-disabled={!pdf}>
              {pdf ? <ExternalLink className="h-5 w-5" /> : <LoaderCircle className="h-5 w-5 animate-spin" />}
              {pdf ? <Bi ar="فتح PDF" en="Open" /> : <Bi ar="جارٍ التجهيز" en="Preparing" />}
            </a>
            <a className={cx("btn btn-ghost tap", !pdf && "pointer-events-none opacity-60")} href={pdf?.url} download={pdf?.name} aria-disabled={!pdf}>
              <Download className="h-5 w-5" /> <Bi ar="تنزيل" en="Download" />
            </a>
            <label className="btn btn-ghost tap relative cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue">
              <CalendarDays className="h-5 w-5" />
              شهر <span className="num">{ym}</span>
              <input
                type="month"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                value={ym}
                max={currentMonth()}
                onChange={(e) => e.target.value && router.replace(`/r/${encodeURIComponent(id)}?${new URLSearchParams({ t: token, month: e.target.value })}`)}
                aria-label="الشهر"
              />
            </label>
            <button className="btn btn-ghost tap" onClick={refresh}>
              <RefreshCw className="h-5 w-5" /> <span className="sm:sr-only">تحديث</span>
            </button>
          </div>

          {/* Preview: the exact PDF pages */}
          <div className="mt-4 grid gap-4">
            {pngs.length > 0
              ? pngs.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser just now
                  <img key={i} src={src} alt={`صفحة ${i + 1}`} className="w-full rounded-lg bg-white shadow-[0_24px_50px_-28px_rgba(15,76,124,.8)]" />
                ))
              : data && <div className="skeleton aspect-[1.41]" role="status" aria-label="جارٍ تجهيز الصفحات" />}
          </div>
        </main>
      )}

      {/* Full-size paper pages, off screen, used to make the PDF */}
      {data && (
        <div ref={holder} dir="ltr" aria-hidden style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          {pages.map((page, i) => (
            <ReportPage key={i} {...data} page={page} index={i} total={pages.length} />
          ))}
        </div>
      )}
    </div>
  );
}
