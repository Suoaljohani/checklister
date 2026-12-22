"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CircleCheck, Clock3, Wrench } from "lucide-react";
import type { MaintenanceReport } from "@/lib/types";
import { api, PageTitle, useData } from "../use-data";

const labels: Record<MaintenanceReport["status"], string> = { new: "جديد", maintenance_contacted: "تم إبلاغ الصيانة", in_progress: "قيد الإصلاح", resolved: "تمت المعالجة" };
export default function MaintenanceAdminPage() {
  const { data, error, reload } = useData<MaintenanceReport[]>("/api/admin/maintenance", 5000);
  const [filter, setFilter] = useState("open");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const knownReports = useRef<Set<string> | null>(null);
  useEffect(() => { if ("Notification" in window) setPermission(Notification.permission); }, []);
  useEffect(() => {
    if (!data) return;
    const known = knownReports.current;
    if (known) {
      const newest = data.find((report) => !known.has(report.id));
      if (newest) {
        const text = `بلاغ جديد: ${newest.device_name} · ${newest.reporter_name}`;
        setNotice(text);
        if ("Notification" in window && Notification.permission === "granted") new Notification("بلاغ عطل جديد", { body: text });
      }
    }
    knownReports.current = new Set(data.map((report) => report.id));
  }, [data]);
  async function enableNotifications() {
    if (!("Notification" in window)) { setNotice("تنبيهات المتصفح غير مدعومة هنا؛ سيظهر التنبيه داخل الصفحة أثناء فتحها."); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") setNotice("لم يتم تفعيل تنبيهات المتصفح؛ ستظل التنبيهات ظاهرة داخل الصفحة أثناء فتحها.");
  }
  const rows = useMemo(() => (data ?? []).filter(r => filter === "all" || (filter === "open" ? r.status !== "resolved" : r.status === filter)), [data, filter]);
  async function update(r: MaintenanceReport, status: MaintenanceReport["status"]) {
    setBusy(r.id);
    await api("/api/admin/maintenance/" + r.id, "PATCH", { status });
    setBusy(""); reload();
  }
  return <div>
    <PageTitle title="بلاغات الأعطال" sub="بلاغات الموظفين ومتابعة الصيانة" />
    <div className="mb-4 flex flex-wrap gap-2">
      <select className="input" value={filter} onChange={e => setFilter(e.target.value)}><option value="open">المفتوحة</option><option value="all">الكل</option><option value="new">جديدة</option><option value="maintenance_contacted">تم إبلاغ الصيانة</option><option value="in_progress">قيد الإصلاح</option><option value="resolved">تمت المعالجة</option></select>
      <span className="chip">{data?.filter(r => r.status === "new").length ?? 0} بلاغ جديد</span>
    </div>
    {error && <p className="mb-3 text-sm text-danger">تعذر تحديث قائمة البلاغات.</p>}
    <div className="grid gap-3">{rows.map(r => <article key={r.id} className="glass rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2 font-semibold"><Wrench className="h-4 w-4 text-sky" />{r.device_name}</div><div className="mt-1 text-sm text-ink-3">{r.department_name} · أبلغت: {r.reporter_name} · {new Date(r.created_at).toLocaleString("ar-SA")}</div></div><span className={r.urgency === "urgent" ? "chip text-danger" : "chip"}>{r.urgency === "urgent" ? "عاجل" : labels[r.status]}</span></div>
      <p className="my-3 whitespace-pre-wrap text-sm">{r.description}</p>
      {r.photo_data_url && <img src={r.photo_data_url} alt="صورة مرفقة بالجهاز" className="mb-3 max-h-64 rounded-xl border border-line object-contain" />}
      {r.admin_note && <p className="mb-3 text-sm text-ink-3">ملاحظة الإدارة: {r.admin_note}</p>}
      <div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1 text-xs text-ink-3"><Clock3 className="h-3.5 w-3.5" />{labels[r.status]}</span>{r.status === "new" && <button disabled={busy === r.id} className="btn btn-ghost btn-sm" onClick={() => update(r, "maintenance_contacted")}>إبلاغ الصيانة</button>}{r.status !== "resolved" && <button disabled={busy === r.id} className="btn btn-ghost btn-sm" onClick={() => update(r, "in_progress")}>قيد الإصلاح</button>}{r.status !== "resolved" && <button disabled={busy === r.id} className="btn btn-primary btn-sm" onClick={() => update(r, "resolved")}><CircleCheck className="h-4 w-4" /> إغلاق البلاغ</button>}</div>
    </article>)}{!rows.length && <div className="glass rounded-2xl p-8 text-center text-ink-3">ما فيه بلاغات في هذا العرض.</div>}</div>
  </div>;
}
