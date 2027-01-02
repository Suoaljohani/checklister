import type { ViewTransitionInstance } from "react";
import { DROP_OPENING, PETAL_OPENINGS } from "./windows";

/**
 * Entering a department through its petal.
 *
 * One camera moves towards the opening in the glass petal. The star's page grows with it, so the glass passes by
 * on all sides, and the department is seen only through the opening until the opening is larger than the screen.
 * Going home is the same move backwards, into the petal of the department being left.
 */
export const DIVE_IN = ["petal-in"];
export const DIVE_OUT = ["petal-out"];
/** On large screens the star stays beside the department: only the lists come out of the petal. */
export const DIVE_BESIDE = ["petal-beside"];

const IN_MS = 580;
const OUT_MS = 460;
const BESIDE_MS = 460;
const STEPS = 26;
/** How near the department already is when the move begins: 1 would be no depth at all. */
const FAR = 0.62;

type Point = { x: number; y: number };
/** An opening on the screen: its centre, the circle that fits in it, and its outline around that centre. */
type Opening = { center: Point; radius: number; outline: Point[] };

/** What was on screen when the link was pressed. By the time the move starts, that page is gone. */
let aimed: { slug: string; page: DOMRect; opening: Opening | null } | null = null;

const shown = (el: Element) => el.getClientRects().length > 0;
const box = (selector: string) => [...document.querySelectorAll(selector)].find(shown)?.getBoundingClientRect();

function openingOf(slug: string): Opening | null {
  const link = [...document.querySelectorAll<HTMLElement>(`[data-department="${CSS.escape(slug)}"]`)].find(shown);
  if (!link) return null;
  const petal = link.dataset.petal;
  const glass = petal ? link.closest("nav")?.querySelector(`[data-glass="${petal}"]`) : link.querySelector("svg");
  const shape = petal ? PETAL_OPENINGS[Number(petal)] : DROP_OPENING;
  if (!glass || !shape) return null;
  // A petal still on its way out under the finger would be measured short of where it is photographed.
  glass.getAnimations().forEach((a) => a.finish());
  const at = glass.getBoundingClientRect();
  const point = ([x, y]: readonly [number, number]) => ({ x: at.x + (at.width * x) / 100, y: at.y + (at.height * y) / 100 });
  const center = point(shape.center);
  return {
    center,
    radius: (at.width * shape.radius) / 100,
    outline: shape.outline.map(point).map((p) => ({ x: p.x - center.x, y: p.y - center.y })),
  };
}

/** Call when a link into or out of a department is pressed. */
export function aim(slug: string) {
  const rect = box("[data-page]");
  aimed = rect ? { slug, page: rect, opening: openingOf(slug) } : null;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Answers the finger at once, then glides to a stop. */
const pace = (t: number) => 0.55 * (1 - (1 - t) ** 3) + 0.45 * (0.5 - Math.cos(Math.PI * t) / 2);
const px = (n: number) => `${n.toFixed(1)}px`;
const polygon = (points: Point[], origin: DOMRect) => points.map((p) => `${px(p.x - origin.x)} ${px(p.y - origin.y)}`).join(",");

/** Maps a fixed point of a page onto a moving point of the screen, at a given size. */
function pose(anchor: Point, to: Point, scale: number, origin: DOMRect): Keyframe {
  return {
    transformOrigin: `${px(anchor.x - origin.x)} ${px(anchor.y - origin.y)}`,
    transform: `translate(${px(to.x - anchor.x)}, ${px(to.y - anchor.y)}) scale(${scale.toFixed(4)})`,
  };
}

/** Where an opening has to end up, and how large, to show the whole screen or just one area of it. */
function target(area: DOMRect, screen: boolean) {
  const left = screen ? 0 : area.left;
  const right = screen ? innerWidth : area.right;
  const top = screen ? 0 : Math.max(0, area.top);
  const bottom = screen ? innerHeight : Math.min(innerHeight, area.bottom);
  return { center: { x: (left + right) / 2, y: (top + bottom) / 2 }, reach: Math.hypot(right - left, bottom - top) / 2 };
}

const STEP = Array.from({ length: STEPS + 1 }, (_, i) => pace(i / STEPS));

/** The camera's way from an opening to the area behind it: where it looks, how near the star is, how near the area is. */
function journey(opening: Opening, area: DOMRect, screen: boolean) {
  const { center, reach } = target(area, screen);
  const full = (reach * 1.06) / opening.radius;
  const path = STEP.map((p) => ({
    p,
    eye: { x: mix(opening.center.x, center.x, p), y: mix(opening.center.y, center.y, p) },
    // Equal steps of zoom look equal when each one multiplies the size.
    zoom: full ** p,
    depth: mix(FAR, 1, p),
  }));
  return { center, path };
}

/** The department, seen only through the opening. */
function within(opening: Opening, area: DOMRect, screen = true): Keyframe[] {
  const { center, path } = journey(opening, area, screen);
  return path.map(({ eye, zoom, depth }) => ({
    ...pose(center, eye, depth, area),
    clipPath: `polygon(${polygon(
      opening.outline.map((o) => ({ x: center.x + (o.x * zoom) / depth, y: center.y + (o.y * zoom) / depth })),
      area,
    )})`,
  }));
}

/** The star's page, with the opening cut out of it. The cut reaches far outside the page, so nothing that overflows is lost. */
function around(opening: Opening, star: DOMRect, area: DOMRect): Keyframe[] {
  const { path } = journey(opening, area, true);
  const [l, t, r, b] = [star.left - 400, star.top - 400, star.right + 400, star.bottom + 400];
  const sheet = [l, r, r, l, l].map((x, i) => ({ x, y: i === 2 || i === 3 ? b : t }));
  const hole = opening.outline.map((o) => ({ x: opening.center.x + o.x, y: opening.center.y + o.y }));
  const clipPath = `polygon(evenodd, ${polygon([...sheet, ...hole, hole[0], sheet[0]], star)})`;
  return path.map(({ p, eye, zoom }) => ({
    ...pose(opening.center, eye, zoom, star),
    clipPath,
    opacity: 1 - Math.min(1, Math.max(0, (p - 0.74) / 0.24)),
  }));
}

type Half = ViewTransitionInstance["new"];
const isDive = (types: string[]) => types.some((t) => t.startsWith("petal-"));
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function run(half: Half, keyframes: Keyframe[], duration: number, reverse = false) {
  const a = half.animate(keyframes, { duration, fill: "both", direction: reverse ? "reverse" : "normal" });
  return () => a.cancel();
}
/** Used when there is no petal to aim at, or when motion is unwelcome. */
const fade = (half: Half, leaving: boolean) => run(half, [{ opacity: 0 }, { opacity: 1 }], 180, leaving);

/** One page's half of the move. */
function dive(half: Half, types: string[], leaving: boolean) {
  if (!isDive(types)) return;
  const out = types.includes(DIVE_OUT[0]);
  const here = box("[data-page]");
  const opening = aimed && (out ? openingOf(aimed.slug) : aimed.opening);
  if (!aimed || !here || !opening || still()) return fade(half, leaving);
  const [star, department] = out ? [here, aimed.page] : [aimed.page, here];
  const frames = out === leaving ? within(opening, department) : around(opening, star, department);
  return run(half, frames, out ? OUT_MS : IN_MS, out);
}

export const diveEnter = (i: ViewTransitionInstance, types: string[]) => dive(i.new, types, false);
export const diveExit = (i: ViewTransitionInstance, types: string[]) => dive(i.old, types, true);

/** Beside the star, the new lists come out of their petal while the previous ones fade. */
export function diveShare(i: ViewTransitionInstance, types: string[]) {
  if (!isDive(types)) return;
  const lists = box("[data-lists]");
  const come = aimed?.opening && lists && !still() ? run(i.new, within(aimed.opening, lists, false), BESIDE_MS) : fade(i.new, false);
  const leave = fade(i.old, true);
  return () => {
    come();
    leave();
  };
}
