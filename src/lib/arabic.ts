/** Arabic counted noun: 1 قائمة واحدة, 2 قائمتان, 3–10 قوائم, 11+ قائمة. */
export function counted(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  return `${n} ${noun(n, one, few, many)}`;
}

/** The noun alone, for a number that is styled on its own. */
export function noun(n: number, one: string, few: string, many: string) {
  const r = n % 100;
  if (r >= 3 && r <= 10) return few;
  return r > 10 ? many : one;
}

export const records = (n: number) => noun(n, "سجل", "سجلات", "سجلًا");
export const lists = (n: number) => counted(n, "قائمة واحدة", "قائمتان", "قوائم", "قائمة");
