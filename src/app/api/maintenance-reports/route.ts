import { currentEmployee, unauthorized } from "@/lib/auth";
import { store } from "@/lib/store";
import type { MaintenanceReport } from "@/lib/types";
import { uid } from "@/lib/utils";

export async function GET() {
  const employee = await currentEmployee();
  if (!employee) return unauthorized();
  try {
    const reports = (await store().list("maintenance_reports"))
      .filter((report) => report.reporter_id === employee.id)
      .slice(0, 50)
      .map(({ photo_data_url: _photo, ...report }) => report);
    return Response.json(reports);
  } catch {
    return Response.json({ error: "تعذر تحميل بلاغاتك" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const employee = await currentEmployee();
  if (!employee) return unauthorized();
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ error: "بيانات البلاغ غير صالحة" }, { status: 400 }); }
  const department_id = String(body.department_id ?? "").trim().slice(0, 80);
  const department_name = String(body.department_name ?? "").trim().slice(0, 80);
  const device_name = String(body.device_name ?? "").trim().slice(0, 120);
  const description = String(body.description ?? "").trim().slice(0, 1000);
  const urgency = body.urgency === "urgent" ? "urgent" : "routine";
  const photo_data_url = typeof body.photo_data_url === "string" ? body.photo_data_url : "";
  if (photo_data_url && (!new RegExp("^data:image/(?:jpeg|png|webp);base64,").test(photo_data_url) || photo_data_url.length > 1_200_000))
    return Response.json({ error: "حجم الصورة كبير أو صيغتها غير مدعومة" }, { status: 400 });
  if (!department_name || !device_name || !description)
    return Response.json({ error: "اختاري القسم والجهاز واكتبي وصف العطل" }, { status: 400 });
  const now = new Date().toISOString();
  const report: MaintenanceReport = {
    id: uid("maint"), department_id, department_name, device_name, description, photo_data_url, urgency,
    status: "new", sort: 0, reporter_id: employee.id, reporter_name: employee.name,
    admin_note: "", created_at: now, updated_at: now,
  };
  try {
    await store().insert("maintenance_reports", report);
    return Response.json({ ok: true, report: { id: report.id, created_at: report.created_at } }, { status: 201 });
  } catch {
    return Response.json({ error: "تعذر حفظ البلاغ الآن، حاولي مرة أخرى" }, { status: 503 });
  }
}
