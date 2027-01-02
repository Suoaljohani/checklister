"use client";

import Link from "next/link";
import { useLayoutEffect, useState, ViewTransition } from "react";
import { Drop } from "@/components/drop";
import { FORWARD } from "@/components/page-motion";
import { fullName, progress, shortName, type Dep } from "@/lib/departments";
import { cx } from "@/lib/utils";
import { direction, PETALS, wedge } from "./layers";
import { Sculpture } from "./sculpture";
import { useTilt } from "./use-tilt";
import css from "./star.module.css";

const count = (d: Dep) => `${d.done}/${d.count}`;

type Goal = { dep: Dep; current: boolean; onPick?: (slug: string) => void };

/** Leads to the department, or picks it on the page that is already open. */
function Target({ dep, current, onPick, ...rest }: Goal & Omit<React.HTMLAttributes<HTMLElement>, "onClick">) {
  if (onPick) return <button type="button" aria-pressed={current} onClick={() => onPick(dep.slug)} {...rest} />;
  return <Link href={`/d/${dep.slug}`} transitionTypes={FORWARD} aria-current={current ? "page" : undefined} draggable={false} {...rest} />;
}

/** The star as the site's navigation: every petal is a department, filled as far as its checklists are done. */
export function StarNav({
  departments,
  current,
  onPick,
  width,
  className,
}: {
  departments: Dep[] | null;
  current?: string;
  /** Choose a department here instead of going to its page. */
  onPick?: (slug: string) => void;
  width: string;
  className?: string;
}) {
  const [hot, setHot] = useState<number | null>(null);
  const { tilt, handlers } = useTilt();
  const petals = departments?.slice(0, PETALS.length) ?? [];
  const buds = departments?.slice(PETALS.length) ?? [];
  const active = petals.findIndex((d) => d.slug === current);

  // The page stays in memory after leaving it: let go of the petal that was pressed.
  useLayoutEffect(() => () => setHot(null), []);

  return (
    <nav aria-label="الأقسام" className={className}>
      <div className={css.frame}>
        <div className={css.nav}>
          <div className={css.lean} {...handlers}>
            <ViewTransition name="star" share="morph" default="none">
              <Sculpture
                levels={petals.map(progress)}
                hot={hot}
                active={active < 0 ? undefined : active}
                width={width}
                tilt={tilt}
                bloom
              />
            </ViewTransition>
            {petals.map((d, i) => {
              const v = direction(i);
              return (
                <Target
                  key={d.id}
                  dep={d}
                  current={d.slug === current}
                  onPick={onPick}
                  className={css.link}
                  data-hot={hot === i}
                  aria-label={`${fullName(d)}، ${d.name_en}: اكتمل ${d.done} من ${d.count}`}
                  onPointerEnter={() => setHot(i)}
                  onPointerDown={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  onPointerCancel={() => setHot(null)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHot(i)}
                  onBlur={() => setHot(null)}
                  style={{ "--dx": v.x.toFixed(3), "--dy": v.y.toFixed(3) } as React.CSSProperties}
                >
                  <span className={css.target} style={{ clipPath: wedge(i) }} />
                  <span className={cx(css.label, css[`label${i}`])}>
                    <span className={css.name}>{shortName(d)}</span>
                    <span className={css.meta} dir="ltr">
                      <span lang="en">{d.name_en}</span>
                      <span className="num font-bold text-sky">{count(d)}</span>
                    </span>
                  </span>
                </Target>
              );
            })}
          </div>
        </div>
      </div>

      {buds.length > 0 && (
        <ul className="relative z-10 flex flex-wrap justify-center gap-2.5">
          {buds.map((d) => (
            <li key={d.id} className="min-w-0 max-w-full">
              <Target
                dep={d}
                current={d.slug === current}
                onPick={onPick}
                className={cx(
                  "glass tap focus-ring flex min-h-[52px] max-w-full items-center gap-2.5 py-2 pe-4 ps-3 text-start [--r:24px] [--tight:7px]",
                  d.slug === current && "outline-2 outline-blue",
                )}
              >
                <Drop value={progress(d)} size={22} />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[15px] font-bold">{shortName(d)}</span>
                  {d.name_ar.trim() && (
                    <span lang="en" className="en block truncate text-[12.5px]">
                      {d.name_en}
                    </span>
                  )}
                </span>
                <span className="num shrink-0 text-[14px] font-bold text-sky">{count(d)}</span>
              </Target>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
