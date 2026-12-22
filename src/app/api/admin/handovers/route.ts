import { connection, type NextRequest } from "next/server";
import { isAdmin, serverNow, unauthorized } from "@/lib/auth";
import { records } from "@/lib/handover";
import { store } from "@/lib/store";
import { currentMonth, monthRange } from "@/lib/utils";

/** Endorsements of one month. Codes are never included. */
export async function GET(req: NextRequest) {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  const m = req.nextUrl.searchParams.get("month") ?? "";
  const r = monthRange(/^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : currentMonth());
  try {
    // Two hours either side, so a pair started around midnight on the 1st is not split.
    const pad = (iso: string, h: number) => new Date(new Date(iso).getTime() + h * 3600e3).toISOString();
    const rows = await store().handovers(pad(r.from, -2), pad(r.to, 2));
    return Response.json(records(rows, serverNow(req)).filter((x) => x.at >= r.from && x.at < r.to));
  } catch {
    return Response.json({ error: "Endorsements are not available (database update 0009)" }, { status: 503 });
  }
}
