import { isAdmin, unauthorized } from "@/lib/auth";
import { store } from "@/lib/store";

const statuses = new Set(["new", "maintenance_contacted", "in_progress", "resolved"]);

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/maintenance/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ error: "بيانات غير صالحة" }, { status: 400 }); }
  const status = String(body.status ?? "");
  if (!statuses.has(status)) return Response.json({ error: "حالة غير معروفة" }, { status: 400 });
  const existing = await store().get("maintenance_reports", id);
  if (!existing) return Response.json({ error: "البلاغ غير موجود" }, { status: 404 });
  const updated = await store().update("maintenance_reports", id, {
    status: status as typeof existing.status,
    admin_note: String(body.admin_note ?? existing.admin_note).trim().slice(0, 1000),
    updated_at: new Date().toISOString(),
  });
  return Response.json(updated);
}
