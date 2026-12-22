import { randomInt } from "node:crypto";
import { connection } from "next/server";
import { currentEmployee, serverNow } from "@/lib/auth";
import { CODE_MINUTES, current, matchCode, partner, tooManyWrong, viewFor } from "@/lib/handover";
import { store } from "@/lib/store";
import type { Handover } from "@/lib/types";
import { uid } from "@/lib/utils";

const fail = (status: number, error: string, error_ar: string) => Response.json({ error, error_ar }, { status });
const signIn = () => fail(401, "Please sign in with your staff account", "سجّل الدخول بحسابك أولاً");
const notReady = () => fail(503, "Shift endorsement is not available right now", "خدمة تسليم الشفت غير متاحة الآن");

/** Recent rows are enough: codes last minutes and an endorsement is dropped after an hour. */
const recent = (now: Date) => store().handovers(new Date(now.getTime() - 3 * 3600e3).toISOString(), new Date(now.getTime() + 60e3).toISOString());

const code = (rows: Handover[]) => {
  const used = new Set(rows.map((h) => h.code));
  let c = "";
  do c = String(randomInt(0, 1_000_000)).padStart(6, "0");
  while (used.has(c));
  return c;
};
const expiry = (now: Date) => new Date(now.getTime() + CODE_MINUTES * 60e3).toISOString();

/** The signed-in nurse's current endorsement, polled by their phone. */
export async function GET(req: Request) {
  await connection();
  const now = serverNow(req);
  let rows: Handover[];
  try {
    rows = await recent(now);
  } catch {
    return notReady();
  }
  const e = await currentEmployee();
  const mine = e && current(rows, e.id, now);
  return Response.json({ signed_in: !!e, handover: mine ? viewFor(rows, mine) : null }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const e = await currentEmployee();
  if (!e) return signIn();
  const body = (await req.json().catch(() => ({}))) as { action?: string; role?: string; department?: string; code?: string };
  const now = serverNow(req);
  const s = store();
  let rows: Handover[];
  try {
    rows = await recent(now);
  } catch {
    return notReady();
  }
  const mine = current(rows, e.id, now);
  const done = !!mine && !!partner(rows, mine);
  /** Answer from fresh data: the other phone may have written in the meantime. */
  const reply = async (id: string) => {
    const after = await recent(now);
    const h = after.find((x) => x.id === id);
    return Response.json({ signed_in: true, handover: h && !h.cancelled ? viewFor(after, h) : null });
  };

  if (body.action === "start") {
    const role = body.role === "out" || body.role === "in" ? body.role : null;
    const dep = (await s.list("departments")).find((d) => d.active && d.slug === body.department);
    if (!role || !dep) return fail(400, "Choose finishing or starting", "اختر: أسلّم أو أستلم");
    if (mine && !done) await s.update("shift_handovers", mine.id, { cancelled: true });
    const at = now.toISOString();
    const row: Handover = {
      id: uid("ho"),
      department_id: dep.id,
      department_name: dep.name_en,
      role,
      employee_id: e.id,
      employee_name: e.name,
      employee_no: e.employee_no,
      code: code(rows),
      expires_at: expiry(now),
      peer_id: null,
      peer_at: null,
      attempts: 0,
      cancelled: false,
      sort: 0,
      created_at: at,
      updated_at: at,
    };
    await s.insert("shift_handovers", row);
    return reply(row.id);
  }

  if (!mine) return fail(409, "This endorsement has ended. Start again.", "انتهى هذا التسليم. ابدأ من جديد.");
  if (done) return reply(mine.id);

  if (body.action === "refresh") {
    await s.update("shift_handovers", mine.id, { code: code(rows), expires_at: expiry(now) });
    return reply(mine.id);
  }

  if (body.action === "cancel") {
    await s.update("shift_handovers", mine.id, { cancelled: true });
    // The other nurse may have typed my code at this very moment: then it is complete, and stays complete.
    const after = await recent(now);
    const h = after.find((x) => x.id === mine.id);
    if (h && partner(after, { ...h, cancelled: false })) await s.update("shift_handovers", mine.id, { cancelled: false });
    return reply(mine.id);
  }

  if (body.action === "confirm") {
    if (mine.peer_id) return reply(mine.id);
    if (tooManyWrong(rows, e.id, now)) return fail(429, "Too many wrong codes. Try again in 15 minutes.", "محاولات خاطئة كثيرة. حاول بعد 15 دقيقة.");
    const m = matchCode(rows, mine, String(body.code ?? "").replace(/\D/g, ""), now);
    if ("error" in m) {
      if (m.wrong) await s.update("shift_handovers", mine.id, { attempts: mine.attempts + 1, updated_at: now.toISOString() });
      return fail(m.wrong ? 400 : 409, m.error, m.error_ar);
    }
    await s.update("shift_handovers", mine.id, { peer_id: m.peer.id, peer_at: now.toISOString() });
    return reply(mine.id);
  }
  return fail(400, "Unknown action", "طلب غير معروف");
}
