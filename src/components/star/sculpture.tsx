"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { motion, type MotionStyle } from "motion/react";
import { cx } from "@/lib/utils";
import { clearAbove, direction, HUB, PETALS, type Box, type Plane } from "./layers";
import css from "./star.module.css";

const PLANES: Plane[] = ["dark", "light"];
const place = ([left, top, width, height]: Box) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });

/** React holds a whole page back until its images have loaded, unless they have a load handler. The star can fill in. */
const dontWait = () => {};

/** One glass layer. `share` is its part of the star's width, so the browser picks the right file. */
function Layer({ name, width, share, ...rest }: { name: string; width: string; share: number } & React.ComponentProps<"img">) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-cut transparent layers with their own sizes
    <img
      alt=""
      draggable={false}
      decoding="async"
      onLoad={dontWait}
      src={`/star/${name}-800.webp`}
      srcSet={`/star/${name}-800.webp ${Math.round(800 * share)}w, /star/${name}-1400.webp ${Math.round(1400 * share)}w`}
      sizes={`calc(${width} * ${share.toFixed(2)})`}
      {...rest}
    />
  );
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
  width,
  bloom = false,
  tilt,
  className,
}: {
  levels: number[];
  hot?: number | null;
  /** Petal of the page being shown: it stays out and the others step back. */
  active?: number;
  /** Rendered width of the whole star, as a CSS length. */
  width: string;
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
    <div className={cx(css.stage, opening && css.bloom, className)} aria-hidden>
      <motion.div className={css.scene} style={tilt}>
        <div className={cx(css.plane, css.shadow)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- one small static layer */}
          <img src="/star/shadow-700.webp" alt="" className={css.cover} draggable={false} onLoad={dontWait} />
        </div>
        {PLANES.map((plane) => (
          <div key={plane} className={cx(css.plane, css[plane])}>
            {PETALS.map((petal, i) => {
              const d = direction(i);
              const share = petal[plane][2] / 100;
              return (
                <div
                  key={i}
                  className={css.piece}
                  data-glass={plane === "light" ? i : undefined}
                  data-hot={hot === i || active === i}
                  data-quiet={active !== undefined && active !== i && hot !== i}
                  style={{ ...place(petal[plane]), "--i": i, "--dx": d.x.toFixed(3), "--dy": d.y.toFixed(3) } as React.CSSProperties}
                >
                  <Layer name={`${i}-${plane}-clear`} width={width} share={share} />
                  <Layer
                    name={`${i}-${plane}-full`}
                    width={width}
                    share={share}
                    className={css.fill}
                    style={{ clipPath: `inset(${clearAbove(i, plane, levels[i] ?? 0).toFixed(1)}% 0 0 0)` }}
                  />
                  {plane === "light" && <span className={css.glint} style={{ "--shape": `url(/star/${i}-light-clear-800.webp)` } as React.CSSProperties} />}
                </div>
              );
            })}
          </div>
        ))}
        <div className={cx(css.plane, css.hub)}>
          <div className={css.piece} style={place(HUB)}>
            <Layer name="hub" width={width} share={HUB[2] / 100} />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
