"use client";

/*
 * Photo editing for news posts, on a canvas in the admin's browser. The preview and the final photo use
 * the same render(), so what is shown is what is posted. Colours are changed pixel by pixel because
 * Safari on iPhone does not support canvas filters.
 */

export type Ratio = "original" | "9:16" | "4:5" | "1:1";
export type TextItem = { id: number; text: string; /** Centre, 0–1 of the photo. */ x: number; y: number; /** 0–1 of the photo's width. */ size: number; color: string; box: boolean };
export type Look = { brightness: number; contrast: number; saturation: number; warmth: number };
export type Edits = {
  ratio: Ratio;
  zoom: number;
  /** Centre of the visible part, 0–1 of the turned photo. */
  cx: number;
  cy: number;
  /** Quarter turns clockwise. */
  turns: number;
  flip: boolean;
  look: Look;
  texts: TextItem[];
};

export const PLAIN: Look = { brightness: 0, contrast: 0, saturation: 0, warmth: 0 };
export const NO_EDITS: Edits = { ratio: "original", zoom: 1, cx: 0.5, cy: 0.5, turns: 0, flip: false, look: PLAIN, texts: [] };
export const MAX_ZOOM = 4;

export const LOOKS: { name: string; look: Look }[] = [
  { name: "الأصلي", look: PLAIN },
  { name: "واضح", look: { brightness: 12, contrast: 18, saturation: 10, warmth: 0 } },
  { name: "حيوي", look: { brightness: 4, contrast: 14, saturation: 45, warmth: 6 } },
  { name: "دافئ", look: { brightness: 4, contrast: 4, saturation: 8, warmth: 45 } },
  { name: "بارد", look: { brightness: 2, contrast: 8, saturation: 0, warmth: -45 } },
  { name: "أبيض وأسود", look: { brightness: 4, contrast: 18, saturation: -100, warmth: 0 } },
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export async function loadPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error("تعذّرت قراءة الصورة. استخدم JPG أو PNG · Could not read this photo");
    });
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; // see-through PNGs would turn black as JPEG
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Visible part, in pixels of the turned photo. */
export function cropOf(src: { width: number; height: number }, e: Edits) {
  const odd = e.turns % 2 === 1;
  const rw = odd ? src.height : src.width;
  const rh = odd ? src.width : src.height;
  const [a, b] = e.ratio === "original" ? [rw, rh] : e.ratio.split(":").map(Number);
  const w = Math.min(rw, (rh * a) / b) / e.zoom;
  const h = (w * b) / a;
  return { rw, rh, w, h, x: clamp(e.cx * rw, w / 2, rw - w / 2), y: clamp(e.cy * rh, h / 2, rh - h / 2) };
}

/** Moves the visible part by a share of its own size, staying inside the photo. */
export function pan(src: HTMLCanvasElement, e: Edits, dx: number, dy: number): Edits {
  const c = cropOf(src, e);
  return {
    ...e,
    cx: clamp(c.x - dx * c.w, c.w / 2, c.rw - c.w / 2) / c.rw,
    cy: clamp(c.y - dy * c.h, c.h / 2, c.rh - c.h / 2) / c.rh,
  };
}

/** A quarter turn clockwise as seen on screen, keeping the same part in view. */
export const turn = (e: Edits): Edits => ({ ...e, turns: (e.turns + (e.flip ? 3 : 1)) % 4, cx: 1 - e.cy, cy: e.cx });
export const mirror = (e: Edits): Edits => ({ ...e, flip: !e.flip, cx: 1 - e.cx });

function recolor(g: CanvasRenderingContext2D, w: number, h: number, k: Look) {
  if (!k.brightness && !k.contrast && !k.saturation && !k.warmth) return;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const con = 1 + (k.contrast / 100) * 0.8;
  const add = k.brightness * 0.9;
  const sat = 1 + k.saturation / 100;
  const warm = k.warmth * 0.35;
  for (let i = 0; i < d.length; i += 4) {
    const r = (d[i] - 128) * con + 128 + add + warm;
    const gr = (d[i + 1] - 128) * con + 128 + add;
    const b = (d[i + 2] - 128) * con + 128 + add - warm;
    const l = 0.299 * r + 0.587 * gr + 0.114 * b;
    d[i] = l + (r - l) * sat; // the array clamps to 0–255
    d[i + 1] = l + (gr - l) * sat;
    d[i + 2] = l + (b - l) * sat;
  }
  g.putImageData(img, 0, 0);
}

const fontOf = (px: number) => `700 ${px}px ${getComputedStyle(document.body).fontFamily}`;

/** Loads the letters needed, so the first drawing already uses the site's font. */
export const loadFont = (text: string) => document.fonts.load(fontOf(40), text).catch(() => []);

function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    let cur = "";
    for (const word of line.split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && g.measureText(next).width > max) {
        out.push(cur);
        cur = word;
      } else cur = next;
    }
    out.push(cur);
  }
  return out;
}

/** Position of a text on the photo, 0–1. */
export type Bounds = { id: number; x: number; y: number; w: number; h: number };

function drawText(g: CanvasRenderingContext2D, t: TextItem, W: number, H: number): Bounds {
  const px = t.size * W;
  g.save();
  g.font = fontOf(px);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.direction = /[\u0600-\u06ff]/.test(t.text) ? "rtl" : "ltr";
  const lines = wrap(g, t.text, W * 0.88);
  const lh = px * 1.45;
  const w = Math.max(...lines.map((l) => g.measureText(l).width)) + px * 0.9;
  const h = lines.length * lh + px * 0.3;
  const x = t.x * W;
  const y = t.y * H;
  if (t.box) {
    g.fillStyle = t.color === "#111827" ? "rgba(255,255,255,.88)" : "rgba(8,20,30,.72)";
    g.beginPath();
    if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, px * 0.35);
    else g.rect(x - w / 2, y - h / 2, w, h);
    g.fill();
  } else {
    g.shadowColor = t.color === "#111827" ? "rgba(255,255,255,.7)" : "rgba(0,0,0,.65)";
    g.shadowBlur = px * 0.22;
  }
  g.fillStyle = t.color;
  lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh));
  g.restore();
  return { id: t.id, x: t.x - w / W / 2, y: t.y - h / H / 2, w: w / W, h: h / H };
}

/** Draws the edited photo. side: length of the longer side in pixels. */
export function render(out: HTMLCanvasElement, src: HTMLCanvasElement, e: Edits, side: number): Bounds[] {
  const c = cropOf(src, e);
  const k = side / Math.max(c.w, c.h);
  const W = Math.max(1, Math.round(c.w * k));
  const H = Math.max(1, Math.round(c.h * k));
  if (out.width !== W) out.width = W;
  if (out.height !== H) out.height = H;
  const g = out.getContext("2d", { willReadFrequently: true })!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingQuality = "high";
  g.save();
  g.translate(W / 2 - c.x * k, H / 2 - c.y * k);
  g.scale(k, k);
  g.translate(c.rw / 2, c.rh / 2);
  if (e.flip) g.scale(-1, 1);
  g.rotate((e.turns * Math.PI) / 2);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  g.restore();
  recolor(g, W, H, e.look);
  return e.texts.filter((t) => t.text.trim()).map((t) => drawText(g, t, W, H));
}

export type Photo = { blob: Blob; width: number; height: number };

/** The photo to post: JPEG, up to 2000 px, at least 1080 so text stays sharp on a small crop. */
export async function exportPhoto(src: HTMLCanvasElement, e: Edits): Promise<Photo> {
  const c = cropOf(src, e);
  const out = document.createElement("canvas");
  const text = e.texts.map((t) => t.text).join("");
  if (text) await loadFont(text);
  render(out, src, e, clamp(Math.max(c.w, c.h), e.texts.length ? 1080 : 1, 2000));
  const blob = await new Promise<Blob>((ok, no) => out.toBlob((b) => (b ? ok(b) : no(new Error("Could not save the photo"))), "image/jpeg", 0.88));
  return { blob, width: out.width, height: out.height };
}
