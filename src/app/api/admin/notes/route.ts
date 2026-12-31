import { connection, type NextRequest } from "next/server";
import { isAdmin, unauthorized } from "@/lib/auth";
import { store } from "@/lib/store";
import type { CheckNote } from "@/lib/types";
import { uid } from "@/lib/utils";

const notReady = () => Response.json({ error: "Notes need database update 0010 · الملاحظات تحتاج تحديث قاعدة البيانات" }, { status: 503 });

export async function GET() {
  await connection();
  if (!(await isAdmin())) return unauthorized();
  try {
    return Response.json(await store().list("check_notes"));
  } catch {
    return notReady();
  }
}

/** Sends a note about a record to the employee who made it. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = (await req.json().catch(() => ({}))) as { submission_id?: string; text?: string };
  const text = String(b.text ?? "").trim().slice(0, 1000);
  if (!text) return Response.json({ error: "Write the note first · اكتب الملاحظة" }, { status: 400 });
  const s = store();
  const sub = b.submission_id ? await s.get("submissions", String(b.submission_id)) : null;
  if (!sub) return Response.json({ error: "Record not found" }, { status: 404 });
  const e = sub.employee_no ? (await s.list("employees")).find((x) => x.employee_no === sub.employee_no) : null;
  if (!e) return Response.json({ error: "This record has no staff account to send to · لا يوجد حساب موظف لهذا السجل" }, { status: 400 });
  const row: CheckNote = {
    id: uid("note"),
    submission_id: sub.id,
    checklist_id: sub.checklist_id,
    employee_id: e.id,
    record_at: sub.submitted_at,
    text,
    read_at: null,
    sort: 0,
    created_at: new Date().toISOString(),
  };
  try {
    return Response.json(await s.insert("check_notes", row));
  } catch {
    return notReady();
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return unauthorized();
  await store().remove("check_notes", req.nextUrl.searchParams.get("id") ?? "");
  return Response.json({ ok: true });
}
