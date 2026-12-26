import { connection } from "next/server";
import { isAdmin, serverNow, unauthorized } from "@/lib/auth";
import { buildStatistics } from "@/lib/statistics";
import { store } from "@/lib/store";

/** Checks per nurse, per month, since the first check. Admin only. */
export async function GET(req: Request) {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  const s = store();
  const [employees, checklists, subs] = await Promise.all([s.list("employees"), s.list("checklists"), s.submissions({ limit: 100000 })]);
  return Response.json(buildStatistics(employees, checklists, subs, serverNow(req)), { headers: { "cache-control": "no-store" } });
}
