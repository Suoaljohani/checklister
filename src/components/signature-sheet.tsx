"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Eraser, LoaderCircle, PenLine } from "lucide-react";
import type SignaturePadType from "signature_pad";
import { Bi } from "./bi";
import { Modal } from "./modal";
import { getSavedSignature, saveSignature } from "./staff";

export function SignatureSheet({
  open,
  busy,
  name,
  onClose,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  name: string;
  onClose: () => void;
  onConfirm: (png: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePadType | null>(null);
  const [empty, setEmpty] = useState(true);
  const [saved, setSaved] = useState<string | null>(null);
  const [mode, setMode] = useState<"saved" | "draw">("draw");
  const [remember, setRemember] = useState(true);
  const [wasOpen, setWasOpen] = useState(false);

  // Each time the sheet opens, offer the saved signature for this name if there is one.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const png = getSavedSignature(name);
      setSaved(png);
      setMode(png ? "saved" : "draw");
      setRemember(true);
    }
  }

  useEffect(() => {
    if (!open || mode !== "draw") return;
    let pad: SignaturePadType | null = null;
    let cancelled = false;
    const resize = () => {
      const c = canvasRef.current;
      if (!c || !pad) return;
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const data = pad.toData();
      c.width = c.offsetWidth * ratio;
      c.height = c.offsetHeight * ratio;
      c.getContext("2d")!.scale(ratio, ratio);
      pad.clear();
      pad.fromData(data);
    };
    import("signature_pad").then(({ default: SignaturePad }) => {
      if (cancelled || !canvasRef.current) return;
      pad = new SignaturePad(canvasRef.current, {
        penColor: "#0d2138",
        minWidth: 0.9,
        maxWidth: 2.6,
        velocityFilterWeight: 0.6,
        backgroundColor: "rgba(0,0,0,0)",
      });
      pad.addEventListener("endStroke", () => setEmpty(pad!.isEmpty()));
      padRef.current = pad;
      setEmpty(true);
      requestAnimationFrame(resize);
    });
    window.addEventListener("resize", resize);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", resize);
      pad?.off();
      padRef.current = null;
    };
  }, [open, mode]);

  function clear() {
    padRef.current?.clear();
    setEmpty(true);
  }

  function confirm() {
    if (mode === "saved" && saved) return onConfirm(saved);
    const pad = padRef.current;
    if (!pad || pad.isEmpty()) return;
    const png = trimmed(canvasRef.current!);
    if (remember) saveSignature(name, png);
    onConfirm(png);
  }

  const ready = mode === "saved" ? !!saved : !empty;

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title={
        <>
          {mode === "saved" ? "وقّع بتوقيعك المحفوظ" : "وقّع بإصبعك"}
          <span lang="en" className="en block text-[14px] text-ink-2">
            {mode === "saved" ? "Use your saved signature" : "Sign with your finger"}
          </span>
        </>
      }
    >
      <p className="text-[15px] text-ink-2">
        توقيعك يؤكد أن <bdi className="font-bold text-ink">{name}</bdi> هو من تحقق من البنود.
      </p>

      <div className="petal-shape relative mt-4 h-[220px] overflow-hidden bg-white/70 shadow-[inset_0_0_0_1px_rgba(11,74,124,.3),inset_0_8px_18px_-12px_rgba(15,76,124,.45)] [--r:28px]">
        {mode === "saved" && saved ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from this phone */}
            <img src={saved} alt="توقيعك المحفوظ" className="absolute inset-0 m-auto max-h-[70%] max-w-[80%] object-contain" />
            <span className="tag absolute end-3 top-3 bg-green-soft text-green">
              <Check className="h-3.5 w-3.5" strokeWidth={3} /> محفوظ على جوالك
            </span>
          </>
        ) : (
          <>
            <canvas ref={canvasRef} className="block h-full w-full touch-none" />
            <div className="pointer-events-none absolute inset-x-8 bottom-12 border-b-2 border-dashed border-ink/20" aria-hidden />
            <p
              className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[14px] text-ink-3 transition-opacity duration-150"
              style={{ opacity: empty ? 1 : 0 }}
            >
              وقّع هنا <span lang="en">Sign here</span>
            </p>
          </>
        )}
      </div>

      {mode === "draw" && (
        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="checkbox" className="h-5 w-5" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={busy} />
          <span>
            احفظ توقيعي على هذا الجوال
            <span lang="en" className="en block text-[13px] text-ink-2">
              Save it for next time
            </span>
          </span>
        </label>
      )}

      <div className="mt-4 flex gap-2.5">
        <button className="btn btn-primary tap min-h-[54px] flex-1" onClick={confirm} disabled={busy || !ready}>
          {busy && <LoaderCircle className="h-5 w-5 animate-spin" />}
          {busy ? <Bi ar="جارٍ الإرسال" en="Submitting" /> : <Bi ar="تأكيد وإرسال" en="Confirm" />}
        </button>
        {mode === "saved" ? (
          <button className="btn btn-ghost tap min-h-[54px]" onClick={() => setMode("draw")} disabled={busy}>
            <PenLine className="h-5 w-5" /> توقيع جديد
          </button>
        ) : (
          <button className="btn btn-ghost tap min-h-[54px]" onClick={clear} disabled={busy || empty}>
            <Eraser className="h-5 w-5" /> مسح
          </button>
        )}
      </div>
    </Modal>
  );
}

/** Crop the transparent margins so the signature fits report cells nicely. */
function trimmed(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const px = ctx.getImageData(0, 0, width, height).data;
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (px[(y * width + x) * 4 + 3] > 10) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 <= x0 || y1 <= y0) return canvas.toDataURL("image/png");
  const pad = 12;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width, x1 + pad); y1 = Math.min(height, y1 + pad);
  const w = x1 - x0, h = y1 - y0;
  const scale = Math.min(1, 600 / w, 240 / h);
  const out = document.createElement("canvas");
  out.width = Math.round(w * scale);
  out.height = Math.round(h * scale);
  out.getContext("2d")!.drawImage(canvas, x0, y0, w, h, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}
