import { isAdmin, unauthorized } from "@/lib/auth";
import { store } from "@/lib/store";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try { return Response.json(await store().list("maintenance_reports")); }
  catch { return Response.json({ error: "تعذر تحميل بلاغات الصيانة" }, { status: 503 }); }
}
