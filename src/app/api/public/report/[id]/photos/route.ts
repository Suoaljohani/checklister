import { connection, type NextRequest } from "next/server";
import { checkReportToken } from "@/lib/auth";
import { store } from "@/lib/store";

/** Photos of one record, for holders of the checklist's report QR code. Fetched one record at a time. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/public/report/[id]/photos">) {
  await connection();
  const { id } = await ctx.params;
  const p = req.nextUrl.searchParams;
  if (!checkReportToken(id, p.get("t"))) return Response.json({ error: "This report link is not valid" }, { status: 403 });
  const sub = await store().get("submissions", p.get("sub") ?? "");
  if (!sub || sub.checklist_id !== id) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ photos: sub.photos ?? {} }, { headers: { "cache-control": "private, max-age=3600" } });
}
