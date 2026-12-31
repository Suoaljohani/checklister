import { connection, type NextRequest } from "next/server";
import { isAdmin, serverNow, unauthorized } from "@/lib/auth";
import { employeeAccount } from "@/lib/slots";
import { monthsBetween } from "@/lib/statistics";
import { store } from "@/lib/store";
import { zoned } from "@/lib/utils";

/** One employee's checks done and missed, for a month or since the start. */
export async function GET(req: NextRequest) {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  const p = req.nextUrl.searchParams;
  const s = store();
  const [e, checklists, subs] = await Promise.all([s.get("employees", p.get("employee") ?? ""), s.list("checklists"), s.submissions({ limit: 100000 })]);
  if (!e) return Response.json({ error: "Not found" }, { status: 404 });
  const now = serverNow(req);
  const current = zoned(now).dayKey.slice(0, 7);
  const oldest = subs.at(-1);
  const months = monthsBetween(oldest ? zoned(oldest.submitted_at).dayKey.slice(0, 7) : current, current);
  return Response.json(employeeAccount(e, checklists, subs, p.get("month") || current, months, now), { headers: { "cache-control": "no-store" } });
}
