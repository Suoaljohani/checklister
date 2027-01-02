"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { motion, type MotionStyle } from "motion/react";
import { cx } from "@/lib/utils";
import { clearAbove, direction, HUB, PETALS, type Box, type Plane } from "./layers";
import { HUB_CELL, PETAL_CELLS, type Cell } from "./sheet";
import css from "./star.module.css";

const PLANES: Plane[] = ["dark", "light"];
const place = ([left, top, width, height]: Box) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });

/** One glass layer, shown from its place on the shared sheet. */
function Layer({ cell, className, style }: { cell: Cell; className?: string; style?: React.CSSProperties }) {
  return <span className={cx(css.layer, className)} style={{ backgroundSize: cell.size, backgroundPosition: cell.position, ...style }} />;
}

/* The opening plays once per visit, not every time someone returns to the star. */
let opened = false;

/**
 * The hospital star as layered glass. `levels` is how full each petal is (0 to 1), clockwise from the top.
 * Purely visual: names, numbers and links sit on top of it in StarNav.
 */
export function Sculpture({
  levels,
  hot = null,
  active,
  bloom = false,
  tilt,
  className,
}: {
  levels: number[];
  hot?: number | null;
  /** Petal of the page being shown: it stays out and the others step back. */
  active?: number;
  bloom?: boolean;
  tilt?: MotionStyle;
  className?: string;
}) {
  const [opening, setOpening] = useState(bloom && !opened);
  useEffect(() => {
    opened = true;
    const t = setTimeout(() => setOpening(false), 1400);
    return () => clearTimeout(t);
  }, []);
  // A page kept in memory would replay the opening when shown again.
  useLayoutEffect(() => () => setOpening(false), []);

  return (
    <>
      {/* Style sheets are read late; this asks for the glass together with the page. */}
      <link rel="preload" as="image" href="/star/layers-1400.webp" media="(min-resolution: 1.5dppx)" />
      <link rel="preload" as="image" href="/star/layers-800.webp" media="not all and (min-resolution: 1.5dppx)" />
      <div className={cx(css.stage, opening && css.bloom, className)} aria-hidden>
        <motion.div className={css.scene} style={tilt}>
          <div className={cx(css.plane, css.shadow)} />
          {PLANES.map((plane) => (
            <div key={plane} className={cx(css.plane, css[plane])}>
              {PETALS.map((petal, i) => {
                const d = direction(i);
                const { clear, full } = PETAL_CELLS[i][plane];
                return (
                  <div
                    key={i}
                    className={css.piece}
                    data-glass={plane === "light" ? i : undefined}
                    data-hot={hot === i || active === i}
                    data-quiet={active !== undefined && active !== i && hot !== i}
                    style={{ ...place(petal[plane]), "--i": i, "--dx": d.x.toFixed(3), "--dy": d.y.toFixed(3) } as React.CSSProperties}
                  >
                    <Layer cell={clear} />
                    <Layer cell={full} className={css.fill} style={{ clipPath: `inset(${clearAbove(i, plane, levels[i] ?? 0).toFixed(1)}% 0 0 0)` }} />
                    {plane === "light" && <span className={css.glint} style={{ maskSize: clear.size, maskPosition: clear.position }} />}
                  </div>
                );
              })}
            </div>
          ))}
          <div className={cx(css.plane, css.hub)}>
            <div className={css.piece} style={place(HUB)}>
              <Layer cell={HUB_CELL} />
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}
