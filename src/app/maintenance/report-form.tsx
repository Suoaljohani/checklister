"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CircleCheck, TriangleAlert, Wrench } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { StaffNav } from "@/components/staff-nav";
import type { MaintenanceReport } from "@/lib/types";

type Department = { id: string; name_ar: string; name_en: string };
type StaffReport = Pick<MaintenanceReport, "id" | "device_name" | "department_name" | "status" | "urgency" | "created_at" | "updated_at">;
const statusLabels: Record<MaintenanceReport["status"], string> = { new: "جديد", maintenance_contacted: "تم إبلاغ الصيانة", in_progress: "قيد الإصلاح", resolved: "تمت المعالجة" };
export function MaintenanceReportForm() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [device, setDevice] = useState("");
  const [description, setDescription] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [reports, setReports] = useState<StaffReport[]>([]);
  const [statusNotice, setStatusNotice] = useState("");
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const seenStatuses = useRef<Map<string, MaintenanceReport["status"]> | null>(null);

  useEffect(() => { if ("Notification" in window) setPermission(Notification.permission); }, []);
  useEffect(() => {
    let active = true;
    async function refreshReports() {
      try {
        const response = await fetch("/api/maintenance-reports", { cache: "no-store" });
        if (!response.ok) return;
        const next = (await response.json()) as StaffReport[];
        if (!active) return;
        const previous = seenStatuses.current;
        if (previous) {
          for (const report of next) {
            const oldStatus = previous.get(report.id);
            if (oldStatus && oldStatus !== report.status) {
              const text = `${report.device_name}: ${statusLabels[report.status]}`;
              setStatusNotice(text);
              if ("Notification" in window && Notification.permission === "granted") new Notification("تحديث على بلاغ العطل", { body: text });
            }
          }
        }
        seenStatuses.current = new Map(next.map(report => [report.id, report.status]));
        setReports(next);
      } catch {}
    }
    void refreshReports();
    const timer = window.setInterval(() => void refreshReports(), 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  async function enableNotifications() {
    if (!("Notification" in window)) { setStatusNotice("تنبيهات المتصفح غير مدعومة هنا؛ ستظهر تحديثات البلاغ داخل الصفحة وهي مفتوحة."); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") setStatusNotice("لم يتم تفعيل تنبيهات المتصفح؛ ستظهر تحديثات البلاغ داخل الصفحة وهي مفتوحة.");
  }

  useEffect(() => {
    fetch("/api/public/departments").then(r => r.json()).then(j => setDepartments(j.departments ?? [])).catch(() => {});
  }, []);
  async function attachPhoto(file?: File) {
    if (!file) { setPhotoDataUrl(""); return; }
    if (!file.type.startsWith("image/")) { setMessage("اختاري ملف صورة."); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("canvas unavailable");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      let data = canvas.toDataURL("image/jpeg", 0.72);
      if (data.length > 1_200_000) data = canvas.toDataURL("image/jpeg", 0.48);
      if (data.length > 1_200_000) { setMessage("الصورة كبيرة؛ اختاري صورة أصغر."); return; }
      setPhotoDataUrl(data); setMessage("");
    } catch { setMessage("تعذر تجهيز الصورة. اختاري صورة أخرى."); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const dep = departments.find(d => d.id === departmentId);
    const r = await fetch("/api/maintenance-reports", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ department_id: departmentId, department_name: dep?.name_ar || dep?.name_en || "قسم الطوارئ", device_name: device, description, photo_data_url: photoDataUrl, urgency: urgent ? "urgent" : "routine" }),
    });
    const result = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMessage(r.status === 401 ? "سجلي دخولك من صفحة القوائم أولًا، ثم افتحي بلاغ العطل." : result.error || "تعذر إرسال البلاغ."); return; }
    setDone(true);
  }
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-[max(16px,env(safe-area-inset-top))] sm:px-6">
      <header className="mb-8 flex items-center justify-between"><Link href="/" className="btn btn-ghost btn-sm"><ArrowRight className="h-4 w-4" /> رجوع</Link><Wordmark compact /></header>
      <div className="glass rounded-3xl p-5 sm:p-8">
        {done ? <div className="py-8 text-center"><CircleCheck className="mx-auto mb-3 h-12 w-12 text-sky" /><h1 className="text-2xl font-semibold">وصل بلاغك</h1><p className="mt-2 text-ink-3">تم تسجيل العطل في لوحة الإدارة لمتابعته.</p><button className="btn btn-primary mt-6" onClick={() => { setDone(false); setDevice(""); setDescription(""); setPhotoDataUrl(""); setUrgent(false); }}>إرسال بلاغ آخر</button></div> :
        <><div className="mb-6 flex items-start gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky/10 text-sky"><Wrench className="h-6 w-6" /></span><div><h1 className="text-2xl font-semibold">بلاغ عطل جهاز</h1><p className="mt-1 text-sm text-ink-3">أرسلي البلاغ فور ملاحظة العطل، في أي وقت.</p></div></div>
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">القسم<select required value={departmentId} onChange={e => setDepartmentId(e.target.value)} className="input"><option value="">اختاري القسم</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name_ar || d.name_en}</option>)}</select></label>
          <label className="grid gap-1.5 text-sm font-medium">اسم الجهاز<input required value={device} onChange={e => setDevice(e.target.value)} className="input" placeholder="مثال: جهاز تخطيط القلب" /></label>
          <label className="grid gap-1.5 text-sm font-medium">وصف المشكلة<textarea required value={description} onChange={e => setDescription(e.target.value)} className="input min-h-28" placeholder="ما الذي لا يعمل؟ ومتى لاحظتِ المشكلة؟" /></label>
          <label className="grid gap-1.5 text-sm font-medium">صورة للجهاز (اختياري)<input type="file" accept="image/*" capture="environment" className="input" onChange={e => void attachPhoto(e.target.files?.[0])} /></label>
          {photoDataUrl && <div className="flex items-center gap-3 rounded-xl border border-line p-2"><img src={photoDataUrl} alt="معاينة صورة الجهاز" className="h-20 w-20 rounded-lg object-cover" /><button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhotoDataUrl("")}>إزالة الصورة</button></div>}
          <label className="flex items-center gap-3 rounded-xl border border-line p-3 text-sm"><input type="checkbox" checked={urgent} onChange={e => setUrgent(e.target.checked)} /><TriangleAlert className="h-4 w-4 text-danger" />العطل عاجل ويؤثر في تقديم الرعاية</label>
          {message && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{message}</p>}
          <button disabled={busy} className="btn btn-primary mt-1 w-full">{busy ? "جارٍ الإرسال…" : "إرسال بلاغ العطل"}</button>
        </form></>}
      </div>
      {reports.length > 0 && <section className="mt-4 grid gap-3" aria-labelledby="my-maintenance-reports">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="my-maintenance-reports" className="text-lg font-semibold">متابعة بلاغاتي</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void enableNotifications()}>{permission === "granted" ? "تنبيهات المتصفح مفعلة" : "تفعيل تنبيهات المتصفح"}</button>
        </div>
        {statusNotice && <div role="status" aria-live="polite" className="flex items-center justify-between gap-3 rounded-xl border border-sky/30 bg-sky/10 p-3 text-sm"><span>{statusNotice}</span><button type="button" className="btn btn-ghost btn-sm" onClick={() => setStatusNotice("")}>إخفاء</button></div>}
        {reports.map(report => <article key={report.id} className="glass rounded-2xl p-4">
          <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{report.device_name}</p><p className="mt-1 text-sm text-ink-3">{report.department_name} · {new Date(report.created_at).toLocaleString("ar-SA")}</p></div><span className={report.status === "resolved" ? "chip text-green" : report.status === "new" ? "chip text-danger" : "chip"}>{statusLabels[report.status]}</span></div>
        </article>)}
      </section>}
      <StaffNav />
    </main>
  );
}
