import type { Department } from "./types";

export const DEPARTMENTS_URL = "/api/public/departments";
export const departmentUrl = (slug: string) => `${DEPARTMENTS_URL}/${slug}`;

export type NextCheck = { id: string; title_en: string; title_ar: string; icon: string; until?: string; left: number | null };
export type Dep = Department & { count: number; done: number; pending: number; next: NextCheck | null };
export type Departments = { departments: Dep[] };

const tidy = (s: string) => s.replace(/ـ+/g, "ـ").replace(/\s+/g, " ").trim();

/** Arabic name, or the English one when no Arabic name was entered. */
export const fullName = (d: Pick<Department, "name_ar" | "name_en">) => tidy(d.name_ar) || tidy(d.name_en);

/** Name for a petal: every room is a "غرفة", so that word is left out. */
export const shortName = (d: Pick<Department, "name_ar" | "name_en">) => fullName(d).replace(/^(غرفة|قسم)\s+/, "");

export const progress = (d: Pick<Dep, "count" | "done">) => (d.count ? d.done / d.count : 0);

/** The check to offer first: in the place this phone was last used, otherwise whichever closes soonest. */
export function nextCheck(deps: Dep[], lastSlug: string | null) {
  const open = deps.filter((d) => d.next);
  return (
    open.find((d) => d.slug === lastSlug) ?? open.sort((a, b) => (a.next!.left ?? Infinity) - (b.next!.left ?? Infinity) || a.sort - b.sort)[0] ?? null
  );
}
