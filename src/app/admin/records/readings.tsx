import type { Checklist, Submission } from "@/lib/types";
import { cx, formatValue, isOutOfRange } from "@/lib/utils";

const MISSING_SHOWN = 4;
const VALUES_SHOWN = 8;
const PLAIN = "bg-white/80 text-ink shadow-[inset_0_0_0_1px_var(--line)]";
const BAD = "bg-danger/10 text-danger";

/** A record in one line: how many items were ticked, what was missing, and the readings. */
export function Readings({ c, r }: { c: Checklist; r: Submission }) {
  const checks = c.fields.filter((f) => f.type === "check");
  const missing = checks.filter((f) => r.values[f.key] === false);
  const others = c.fields.filter((f) => f.type !== "check" && f.type !== "heading");
  return (
    <>
      {checks.length > 0 && (
        <span className={cx("tag num", missing.length ? BAD : PLAIN)} dir="ltr">
          {checks.length - missing.length}/{checks.length} ✓
        </span>
      )}
      {missing.slice(0, MISSING_SHOWN).map((f) => (
        <span key={f.key} className={cx("tag", BAD)}>
          ✗ <bdi>{f.label_ar || f.label_en}</bdi>
        </span>
      ))}
      {missing.length > MISSING_SHOWN && (
        <span className={cx("tag num", BAD)} dir="ltr">
          +{missing.length - MISSING_SHOWN}
        </span>
      )}
      {others.slice(0, VALUES_SHOWN).map((f) => {
        const v = r.values[f.key];
        const bad = isOutOfRange(f, v) || (f.type === "yesno" && v === false);
        return (
          <span key={f.key} className={cx("tag num", bad ? BAD : PLAIN)} title={f.label_ar || f.label_en} dir="ltr">
            {formatValue(f, v) || "—"}
          </span>
        );
      })}
    </>
  );
}
