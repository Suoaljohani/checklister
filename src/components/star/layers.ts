/** Position of every glass layer inside the star's square frame, in percent: left, top, width, height. */
export type Box = readonly [left: number, top: number, width: number, height: number];
export type Plane = "dark" | "light";

/** Petals clockwise from the top. Each one is a deep blue sheet behind a lighter one. */
export const PETALS: readonly Record<Plane, Box>[] = [
  { dark: [47.21, 12.68, 17.11, 33.21], light: [36.75, 8.39, 21.32, 34.93] },
  { dark: [56.79, 42.11, 33.54, 19.82], light: [58.96, 34.04, 34.61, 21.61] },
  { dark: [48.32, 58.54, 24.96, 31.0], light: [54.07, 59.29, 23.86, 32.18] },
  { dark: [22.68, 57.57, 25.86, 29.0], light: [22.29, 62.32, 27.89, 29.29] },
  { dark: [11.32, 33.5, 31.89, 22.43], light: [6.43, 37.61, 33.07, 22.96] },
];

export const HUB: Box = [36.18, 39.89, 27.71, 27.71];
const CENTER = { x: HUB[0] + HUB[2] / 2, y: HUB[1] + HUB[3] / 2 };

/** Unit vector from the hub through the tip of petal `i`. */
export function direction(i: number) {
  const a = (i * 72 * Math.PI) / 180;
  return { x: Math.sin(a), y: -Math.cos(a) };
}

/** The fifth of the star that belongs to petal `i`, as a clip-path: an easy target for a thumb. */
export function wedge(i: number, radius = 52) {
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(CENTER.x + Math.sin(a) * radius).toFixed(2)}% ${(CENTER.y - Math.cos(a) * radius).toFixed(2)}%`;
  };
  const mid = i * 72;
  return `polygon(${CENTER.x}% ${CENTER.y}%, ${[-36, -18, 0, 18, 36].map((d) => at(mid + d)).join(", ")})`;
}

/** How much of a layer stays clear above the liquid, when its petal is filled to `level` (0 to 1). */
export function clearAbove(i: number, plane: Plane, level: number) {
  const { dark, light } = PETALS[i];
  const top = Math.min(dark[1], light[1]);
  const bottom = Math.max(dark[1] + dark[3], light[1] + light[3]);
  const surface = bottom - (bottom - top) * level;
  const [, y, , h] = PETALS[i][plane];
  return Math.min(100, Math.max(0, ((surface - y) / h) * 100));
}
