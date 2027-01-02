/**
 * Where every glass layer lies on the sheet `public/star/layers-*.webp`, as CSS background values.
 * One file instead of 21 keeps a first visit light. Generated from the cut layers together with the sheet.
 */
export type Cell = { size: string; position: string };

/** Petals clockwise from the top. */
export const PETAL_CELLS: readonly Record<"dark" | "light", { clear: Cell; full: Cell }>[] = [
  {
    dark: {
      clear: { size: "583.333% 665.376%", position: "53.793% 0%" },
      full: { size: "583.333% 665.376%", position: "75.69% 0%" },
    },
    light: {
      clear: { size: "469.799% 632.72%", position: "0% 0%" },
      full: { size: "469.799% 632.72%", position: "28.312% 0%" },
    },
  },
  {
    dark: {
      clear: { size: "297.872% 1112.95%", position: "53.548% 88.743%" },
      full: { size: "297.872% 1112.95%", position: "0% 99.964%" },
    },
    light: {
      clear: { size: "289.256% 1024.5%", position: "50.218% 77.758%" },
      full: { size: "289.256% 1024.5%", position: "0% 89.506%" },
    },
  },
  {
    dark: {
      clear: { size: "400% 712.903%", position: "66.286% 18.91%" },
      full: { size: "400% 712.903%", position: "0% 36.353%" },
    },
    light: {
      clear: { size: "419.162% 687.556%", position: "0% 19.024%" },
      full: { size: "419.162% 687.556%", position: "32.645% 19.024%" },
    },
  },
  {
    dark: {
      clear: { size: "386.74% 762.069%", position: "0% 52.641%" },
      full: { size: "386.74% 762.069%", position: "36.224% 52.641%" },
    },
    light: {
      clear: { size: "358.974% 754.634%", position: "36.04% 36.028%" },
      full: { size: "358.974% 754.634%", position: "76.04% 36.028%" },
    },
  },
  {
    dark: {
      clear: { size: "313.901% 985.35%", position: "100% 66.007%" },
      full: { size: "313.901% 985.35%", position: "0% 78.094%" },
    },
    light: {
      clear: { size: "302.376% 960.87%", position: "0% 66.198%" },
      full: { size: "302.376% 960.87%", position: "50.907% 66.198%" },
    },
  },
];

export const HUB_CELL: Cell = { size: "360.825% 797.423%", position: "74.308% 52.291%" };
