"use client";

import { useEffect, useRef, useState } from "react";
import { Check, FlipHorizontal2, LoaderCircle, Plus, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { Bi } from "@/components/bi";
import { Choice } from "@/components/choice";
import { Modal } from "@/components/modal";
import { exportPhoto, loadFont, loadPhoto, LOOKS, MAX_ZOOM, mirror, NO_EDITS, pan, render, turn, type Bounds, type Edits, type Look, type Photo, type Ratio, type TextItem } from "@/lib/photo-edit";
import { Swatches } from "../pickers";
import { DialogActions, Toggle } from "../ui";

const RATIOS: { id: Ratio; ar: string; size?: string }[] = [
  { id: "original", ar: "الأصلي" },
  { id: "9:16", ar: "كامل", size: "9:16" },
  { id: "4:5", ar: "طولي", size: "4:5" },
  { id: "1:1", ar: "مربع", size: "1:1" },
];
const SLIDERS: { key: keyof Look; ar: string; en: string }[] = [
  { key: "brightness", ar: "الإضاءة", en: "Brightness" },
  { key: "contrast", ar: "التباين", en: "Contrast" },
  { key: "saturation", ar: "الألوان", en: "Colour" },
  { key: "warmth", ar: "الدفء", en: "Warmth" },
];
const INKS = ["#ffffff", "#111827", "#FACC15", "#EF4444", "#2FD3E0", "#22C55E"];
const MAX_TEXTS = 8;

type Tab = "crop" | "look" | "text";
const TABS: { value: Tab; ar: string; en: string }[] = [
  { value: "crop", ar: "قص", en: "Crop" },
  { value: "look", ar: "إضاءة", en: "Look" },
  { value: "text", ar: "نص", en: "Text" },
];

export function PhotoEditor({ file, initial, onClose, onSave }: { file: Blob; initial: Edits; onClose: () => void; onSave: (photo: Photo, edits: Edits) => void }) {
  const [src, setSrc] = useState<HTMLCanvasElement | null>(null);
  const [e, setE] = useState(initial);
  const [tab, setTab] = useState<Tab>("crop");
  const [picked, setPicked] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [fonts, setFonts] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bounds = useRef<Bounds[]>([]);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const dragging = useRef<number | null>(null);
  const nextId = useRef(Math.max(0, ...initial.texts.map((t) => t.id)) + 1);

  useEffect(() => {
    let live = true;
    loadPhoto(file).then((c) => live && setSrc(c), (x) => live && setErr((x as Error).message));
    return () => {
      live = false;
    };
  }, [file]);

  const words = e.texts.map((t) => t.text).join("");
  useEffect(() => {
    if (words) loadFont(words).then(() => setFonts((n) => n + 1));
  }, [words]);

  useEffect(() => {
    if (!src || !canvas.current) return;
    const id = requestAnimationFrame(() => canvas.current && (bounds.current = render(canvas.current, src, e, 900)));
    return () => cancelAnimationFrame(id);
  }, [src, e, fonts]);

  const text = e.texts.find((t) => t.id === picked);
  const setText = (patch: Partial<TextItem>) => setE((s) => ({ ...s, texts: s.texts.map((t) => (t.id === picked ? { ...t, ...patch } : t)) }));

  function addText() {
    const id = nextId.current++;
    setE((s) => ({ ...s, texts: [...s.texts, { id, text: "اكتب هنا", x: 0.5, y: Math.min(0.85, 0.3 + s.texts.length * 0.18), size: 0.075, color: "#ffffff", box: true }] }));
    setPicked(id);
  }

  /* One finger moves the text under it, or the photo. Two fingers zoom. */
  const at = (ev: React.PointerEvent) => {
    const r = ev.currentTarget.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width, y: (ev.clientY - r.top) / r.height };
  };
  function down(ev: React.PointerEvent) {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const p = at(ev);
    fingers.current.set(ev.pointerId, p);
    if (fingers.current.size > 1) {
      dragging.current = null;
      return;
    }
    const hit = bounds.current.findLast((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    dragging.current = hit?.id ?? null;
    if (hit) {
      setPicked(hit.id);
      setTab("text");
    }
  }
  function move(ev: React.PointerEvent) {
    const was = fingers.current.get(ev.pointerId);
    if (!was || !src) return;
    const p = at(ev);
    const others = [...fingers.current].filter(([id]) => id !== ev.pointerId).map(([, q]) => q);
    fingers.current.set(ev.pointerId, p);
    const dx = p.x - was.x;
    const dy = p.y - was.y;
    if (others.length) {
      const o = others[0];
      const before = Math.hypot(was.x - o.x, was.y - o.y);
      const after = Math.hypot(p.x - o.x, p.y - o.y);
      if (before > 0.02) setE((s) => pan(src, { ...s, zoom: Math.min(MAX_ZOOM, Math.max(1, (s.zoom * after) / before)) }, dx / 2, dy / 2));
      return;
    }
    const id = dragging.current;
    const keep = (v: number) => Math.min(0.98, Math.max(0.02, v));
    if (id !== null) setE((s) => ({ ...s, texts: s.texts.map((t) => (t.id === id ? { ...t, x: keep(t.x + dx), y: keep(t.y + dy) } : t)) }));
    else setE((s) => pan(src, s, dx, dy));
  }
  function up(ev: React.PointerEvent) {
    fingers.current.delete(ev.pointerId);
    dragging.current = null;
  }

  async function save() {
    if (!src) return;
    setSaving(true);
    try {
      const clean = { ...e, texts: e.texts.filter((t) => t.text.trim()) };
      onSave(await exportPhoto(src, clean), clean);
    } catch (x) {
      setErr((x as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={<Bi ar="تعديل الصورة" en="Edit photo" />}
      footer={
        <DialogActions error={err}>
          <button className="btn btn-ghost tap me-auto" onClick={() => (setE(NO_EDITS), setPicked(null))} disabled={saving}>
            <RotateCcw className="h-[18px] w-[18px]" /> إرجاع الأصل
          </button>
          <button className="btn btn-primary tap" onClick={save} disabled={!src || saving}>
            {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} <Bi ar="حفظ" en="Done" />
          </button>
        </DialogActions>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_300px]">
        {/* Stays in view on phones while the controls below it scroll. */}
        <div className="petal-shape sticky -top-2 z-10 grid h-[38dvh] place-items-center self-start overflow-hidden bg-[#0b3357] [--r:28px] [--tight:8px] sm:static sm:h-[58dvh]">
          {src ? (
            <canvas
              ref={canvas}
              className="block max-h-[38dvh] max-w-full cursor-grab touch-none active:cursor-grabbing sm:max-h-[58dvh]"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              role="img"
              aria-label="معاينة الصورة"
            />
          ) : (
            !err && <LoaderCircle className="h-8 w-8 animate-spin text-white" aria-label="جارٍ التحميل" />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Choice label="أدوات التعديل" options={TABS} value={tab} onChange={setTab} />

          {tab === "crop" && (
            <>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-2">
                {RATIOS.map((r) => (
                  <Chip key={r.id} on={e.ratio === r.id} onClick={() => setE({ ...e, ratio: r.id })}>
                    {r.ar} {r.size && <span className="num">{r.size}</span>}
                  </Chip>
                ))}
              </div>
              <Slider ar="تكبير" en="Zoom" min={1} max={MAX_ZOOM} step={0.01} value={e.zoom} show={`${e.zoom.toFixed(1)}×`} onChange={(zoom) => setE({ ...e, zoom })} />
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" className="btn btn-ghost btn-sm tap" onClick={() => setE(turn(e))}>
                  <RotateCw className="h-[18px] w-[18px]" /> تدوير
                </button>
                <button type="button" className="btn btn-ghost btn-sm tap" onClick={() => setE(mirror(e))}>
                  <FlipHorizontal2 className="h-[18px] w-[18px]" /> عكس
                </button>
              </div>
              <p className="hint">اسحب الصورة لاختيار الجزء الظاهر، وكبّر بإصبعين.</p>
            </>
          )}

          {tab === "look" && (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                {LOOKS.map((l) => (
                  <Chip key={l.name} on={SLIDERS.every((s) => l.look[s.key] === e.look[s.key])} onClick={() => setE({ ...e, look: l.look })}>
                    {l.name}
                  </Chip>
                ))}
              </div>
              {SLIDERS.map((s) => (
                <Slider key={s.key} ar={s.ar} en={s.en} min={-100} max={100} step={1} value={e.look[s.key]} show={String(e.look[s.key])} onChange={(v) => setE({ ...e, look: { ...e.look, [s.key]: v } })} />
              ))}
            </>
          )}

          {tab === "text" && (
            <>
              <button type="button" className="btn btn-ghost btn-sm tap" onClick={addText} disabled={e.texts.length >= MAX_TEXTS}>
                <Plus className="h-[18px] w-[18px]" /> إضافة نص
              </button>
              {text && (
                <>
                  <textarea className="field" rows={2} dir="auto" maxLength={200} value={text.text} onChange={(x) => setText({ text: x.target.value })} aria-label="النص فوق الصورة" />
                  <Slider ar="الحجم" en="Size" min={0.03} max={0.2} step={0.005} value={text.size} show={String(Math.round(text.size * 500))} onChange={(size) => setText({ size })} />
                  <Swatches colors={INKS} value={text.color} onChange={(color) => setText({ color })} />
                  <div className="flex items-center justify-between gap-2">
                    <Toggle ar="خلفية للنص" en="Box" checked={text.box} onChange={(box) => setText({ box })} />
                    <button
                      type="button"
                      className="btn btn-danger btn-sm tap"
                      onClick={() => {
                        setE({ ...e, texts: e.texts.filter((t) => t.id !== picked) });
                        setPicked(null);
                      }}
                    >
                      <Trash2 className="h-[18px] w-[18px]" /> حذف
                    </button>
                  </div>
                </>
              )}
              <p className="hint">{e.texts.length ? "اضغط على أي نص في الصورة لتعديله، واسحبه لتغيير مكانه." : "أضف عنوانًا أو تنبيهًا فوق الصورة."}</p>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="chip tap flex-wrap gap-x-1! px-1! leading-tight">
      {children}
    </button>
  );
}

type SliderProps = { ar: string; en: string; value: number; show: string; onChange: (v: number) => void; min: number; max: number; step: number };

function Slider({ ar, en, value, show, onChange, ...range }: SliderProps) {
  return (
    <label className="block text-[15px] font-semibold">
      <span className="flex justify-between">
        <Bi ar={ar} en={en} />
        <span className="num text-ink-2" dir="ltr">
          {show}
        </span>
      </span>
      <input type="range" dir="ltr" value={value} onChange={(e) => onChange(Number(e.target.value))} {...range} />
    </label>
  );
}
