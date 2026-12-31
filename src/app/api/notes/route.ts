import { connection, type NextRequest } from "next/server";
import { currentEmployee, serverNow } from "@/lib/auth";
import { unreadNotes } from "@/lib/notes";
import { store } from "@/lib/store";

/** Unread admin notes for the signed-in employee about one checklist. */
export async function GET(req: NextRequest) {
  await connection();
  const e = await currentEmployee();
  const notes = e ? await unreadNotes(e.id, req.nextUrl.searchParams.get("checklist") ?? "") : [];
  return Response.json(notes.map(({ id, text, record_at }) => ({ id, text, record_at })), { headers: { "cache-control": "no-store" } });
}

/** "I have read this". Employees can only confirm their own notes. */
export async function POST(req: Request) {
  const e = await currentEmployee();
  if (!e) return Response.json({ error: "Please sign in again" }, { status: 401 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  const n = id ? await store().get("check_notes", String(id)) : null;
  if (!n || n.employee_id !== e.id) return Response.json({ error: "Not found" }, { status: 404 });
  if (!n.read_at) await store().update("check_notes", n.id, { read_at: serverNow(req).toISOString() });
  return Response.json({ ok: true });
}
