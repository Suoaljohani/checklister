import type { Stats } from "@/lib/types";
import { cx } from "@/lib/utils";

type Row = Stats["per_checklist"][number];

const W = 120;
const H = 36;
const EDGE = 5;

/** The last readings of a checklist inside its normal range. Readings outside the range are marked. */
export function Sparkline({ row, className }: { row: Row; className?: string }) {
  const values = row.series.flatMap((p) => (p.value === null ? [] : [p.value]));
  const last = values.at(-1);
  if (last === undefined || values.length < 2) return null;

  const { min, max } = row;
  const isOut = (v: number) => (min !== null && v < min) || (max !== null && v > max);
  const low = Math.min(...values, min ?? Infinity);
  const high = Math.max(...values, max ?? -Infinity);
  const span = high - low || 1;
  const x = (i: number) => EDGE + (i / (values.length - 1)) * (W - EDGE * 2);
  const y = (v: number) => H - EDGE - ((v - low) / span) * (H - EDGE * 2);
  const label = `${row.primary_label}: آخر قراءة ${last}${row.primary_unit}${min !== null && max !== null ? `، الطبيعي من ${min} إلى ${max}` : ""}`;

  return (
    <span className={cx("flex items-center gap-2.5", className)} dir="ltr" title={label}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="max-w-full overflow-visible" role="img" aria-label={label}>
        {min !== null && max !== null && <rect x="0" width={W} y={y(max)} height={Math.max(1, y(min) - y(max))} rx="3" fill="rgba(22,145,208,.13)" />}
        <polyline points={values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {values.map((v, i) =>
          isOut(v) || i === values.length - 1 ? (
            <circle key={i} cx={x(i)} cy={y(v)} r="4" fill={isOut(v) ? "var(--danger)" : "var(--brand)"} stroke="#f4faff" strokeWidth="2" />
          ) : null,
        )}
      </svg>
      <span className={cx("num min-w-[3.6em] text-[15px] font-bold", isOut(last) && "text-danger")}>
        {last}
        <span className="text-[12px] font-medium text-ink-2">{row.primary_unit}</span>
      </span>
    </span>
  );
}
