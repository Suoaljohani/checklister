import { connection, type NextRequest } from "next/server";
import { serverNow } from "@/lib/auth";
import { hospitalClock } from "@/lib/shifts";
import { store } from "@/lib/store";
import { standing } from "@/lib/today";
import type { Checklist } from "@/lib/types";

/** Minutes from now until a hospital time of day. Checklists without a shift come last. */
function minutesLeft(until: string | undefined, minute: number) {
  if (!until) return Infinity;
  const [h, m] = until.split(":").map(Number);
  return (h * 60 + m - minute + 1440) % 1440;
}

export async function GET(req: NextRequest) {
  await connection();
  const s = store();
  const now = serverNow(req);
  const [deps, checklists, recent] = await Promise.all([
    s.list("departments"),
    s.list("checklists"),
    s.submissions({ from: new Date(now.getTime() - 36 * 3600e3).toISOString() }),
  ]);
  const { minute } = hospitalClock(now);
  const card = (c: Checklist, until?: string) => ({ id: c.id, title_en: c.title_en, title_ar: c.title_ar, icon: c.icon, until });

  const departments = deps
    .filter((d) => d.active)
    .map((d) => {
      const mine = checklists
        .filter((c) => c.active && c.department_id === d.id)
        .map((c) => ({ c, ...standing(c, recent.filter((r) => r.checklist_id === c.id), now) }));
      const pending = mine.filter((x) => x.pending).sort((a, b) => minutesLeft(a.until, minute) - minutesLeft(b.until, minute));
      const next = pending[0];
      return {
        ...d,
        count: mine.length,
        done: mine.filter((x) => x.done).length,
        pending: pending.length,
        next: next ? { ...card(next.c, next.until), left: next.until ? minutesLeft(next.until, minute) : null } : null,
      };
    });

  return Response.json({
    departments,
    // Not read by this version. Pages opened before the redesign still need it until they are reloaded.
    today: {
      done: departments.reduce((n, d) => n + d.done, 0),
      total: departments.reduce((n, d) => n + d.count, 0),
    },
  });
}
