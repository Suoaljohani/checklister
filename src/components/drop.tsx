import { useId } from "react";
import { cx } from "@/lib/utils";

const PATH = "M20 2C12 14 5 20 5 30a15 15 0 0 0 30 0C35 20 28 14 20 2z";
const TOP = 2;
const HEIGHT = 43;

/** One petal of the star as an icon. It fills from the bottom: empty is not started, full is done. */
export function Drop({ value, size = 28, tone = "blue", className }: { value: number; size?: number; tone?: "blue" | "danger" | "light"; className?: string }) {
  const id = useId();
  const level = Math.min(1, Math.max(0, value));
  const color = tone === "danger" ? "var(--danger)" : tone === "light" ? "#fff" : "var(--brand)";
  return (
    <svg viewBox="0 0 40 46" width={size} height={size * 1.15} className={cx("shrink-0", className)} aria-hidden>
      <clipPath id={id}>
        <path d={PATH} />
      </clipPath>
      <path d={PATH} fill={tone === "light" ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.75)"} />
      <g clipPath={`url(#${id})`}>
        <rect
          x="0"
          y={TOP}
          width="40"
          height={HEIGHT + 2}
          fill={color}
          style={{ transform: `translateY(${(1 - level) * (HEIGHT + 1)}px)`, transition: "transform 620ms var(--ease-in-out)" }}
        />
      </g>
      <path d={PATH} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}
