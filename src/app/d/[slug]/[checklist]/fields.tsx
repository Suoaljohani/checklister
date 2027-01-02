"use client";

import { AnimatePresence, motion } from "motion/react";
import { Camera, Check, CircleAlert, CircleCheck, Minus, Plus, X } from "lucide-react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";
import { digits } from "@/lib/digits";
import type { Field, FieldValue } from "@/lib/types";
import { cx, isOutOfRange, rangeLabel } from "@/lib/utils";
import { PhotoSlot, useCamera } from "./photo";

export type FieldProps = {
  f: Field;
  value: FieldValue | undefined;
  error?: boolean;
  photo?: string;
  onChange: (v: FieldValue) => void;
  onPhoto: (jpeg: string) => void;
};

const PIECES = /^(amp|ampoule|vial|tab|tablet|cap|capsule|pc|piece|box|bottle|bag|unit)s?\.?$/i;

/** Counting pieces (ampoules, cylinders), as opposed to a reading such as a temperature. */
const isCount = (f: Field) => f.type === "number" && f.min == null && f.max == null && (!f.unit || PIECES.test(f.unit));

type Group = { kind: "checks"; fields: Field[] } | { kind: "counts"; fields: Field[] } | { kind: "single"; field: Field };

/** Runs of ticks share one list and runs of counts share one grid; everything else stands alone. */
export function groupFields(fields: Field[]) {
  const out: Group[] = [];
  for (const f of fields) {
    const kind = f.type === "check" ? "checks" : isCount(f) ? "counts" : "single";
    const last = out.at(-1);
    if (kind === "single") out.push({ kind, field: f });
    else if (last && last.kind === kind) last.fields.push(f);
    else out.push({ kind, fields: [f] });
  }
  return out;
}

/** The field's name in whichever languages the admin filled in. */
function Name({ f, className }: { f: Field; className?: string }) {
  return (
    <span className={cx("block leading-snug", className)}>
      {f.label_ar.trim() && <span className="block">{f.label_ar}</span>}
      <span lang="en" className={cx("en block", f.label_ar.trim() && "text-[0.84em] font-medium text-ink-2")}>
        {f.label_en}
      </span>
    </span>
  );
}

/* ---------- Ticks ---------- */

/** Present or missing. The two answers keep their own side, colour and icon. */
function Verdict({ f, value, onChange }: { f: Field; value: FieldValue | undefined; onChange: (v: boolean) => void }) {
  const options = [
    { v: true, label: "موجود", Icon: f.photo ? Camera : Check, on: "bg-green text-white" },
    { v: false, label: "ناقص", Icon: X, on: "bg-danger text-white" },
  ];
  return (
    <div className="flex shrink-0 gap-1.5" role="radiogroup" aria-label={f.label_ar || f.label_en}>
      {options.map(({ v, label, Icon, on }) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={value === v}
          aria-label={label}
          onClick={() => onChange(v)}
          className={cx(
            "tap focus-ring grid h-[46px] w-[50px] place-items-center rounded-[20px] rounded-ss-[6px]",
            value === v ? on : "bg-white/80 text-ink-3 shadow-[inset_0_0_0_1px_var(--line)]",
          )}
        >
          <motion.span animate={{ scale: value === v ? [0.7, 1] : 1 }} transition={{ duration: 0.24, ease: EASE }}>
            <Icon className="h-5 w-5" strokeWidth={2.6} />
          </motion.span>
        </button>
      ))}
    </div>
  );
}

export function CheckRow({ f, value, error, photo, onChange, onPhoto }: FieldProps) {
  const camera = useCamera(onPhoto);
  return (
    <li id={`f-${f.key}`} tabIndex={-1} className={cx("scroll-in py-2.5 outline-none", error && "-mx-2 rounded-[18px] bg-danger/10 px-2")}>
      <div className="flex min-h-[46px] items-center gap-3">
        <div className="min-w-0 flex-1">
          <Name f={f} className="text-[15.5px] font-semibold" />
          {f.qty && (
            <p className="text-[13px] text-ink-2">
              الكمية <bdi className="num">{f.qty}</bdi>
            </p>
          )}
          {error && (
            <p className="text-[13px] font-semibold text-danger">{f.photo && value === true ? "التقط الصورة" : "لم تتم الإجابة"}</p>
          )}
        </div>
        <Verdict
          f={f}
          value={value}
          onChange={(v) => {
            onChange(v);
            if (v && f.photo && !photo) camera.open();
          }}
        />
      </div>
      {camera.input}
      {f.photo && <PhotoSlot needed={value === true} src={photo} onOpen={camera.open} />}
    </li>
  );
}

/* ---------- Counts ---------- */

/** A petal for one medicine or item: minus, the count, plus. Turns blue once it has an answer. */
export function CountCard({ f, value, error, onChange }: FieldProps) {
  const id = `f-${f.key}`;
  const text = value === undefined || value === null ? "" : String(value);
  const answered = text !== "";
  const n = Number(text) || 0;
  const step = (by: number) => onChange(String(Math.max(0, n + by)));
  const button = cx(
    "tap focus-ring grid h-12 w-12 shrink-0 place-items-center rounded-[20px] rounded-ss-[6px]",
    answered ? "bg-white/20 text-white" : "bg-white/85 text-blue shadow-[inset_0_0_0_1px_var(--line)]",
  );
  return (
    <div
      className={cx(
        "petal-shape scroll-in flex min-w-0 flex-col justify-between gap-3 p-3 transition-[background-color,color,box-shadow] duration-300 [--r:26px] [--tight:8px]",
        answered ? "bg-blue text-white shadow-[0_16px_26px_-16px_rgba(11,95,158,.95)]" : "bg-white/60",
        error && "ring-2 ring-danger",
      )}
    >
      <label htmlFor={id} className="px-1 pt-0.5">
        {f.label_ar.trim() && <span className="block text-[16px] font-bold leading-snug">{f.label_ar}</span>}
        <span lang="en" className={cx("en block leading-snug", f.label_ar.trim() ? "text-[13px]" : "text-[15px] font-bold")}>
          {f.label_en}
        </span>
        {f.unit && (
          <span lang="en" className="en block text-[13px]">
            {f.unit}
          </span>
        )}
        {!f.required && <span className="block text-[12.5px]">اختياري</span>}
      </label>
      <div className="flex items-center gap-1" dir="ltr">
        <button type="button" className={button} onClick={() => step(-1)} disabled={answered && n <= 0} aria-label={`إنقاص ${f.label_ar || f.label_en}`}>
          <Minus className="h-5 w-5" strokeWidth={2.4} />
        </button>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={text}
          placeholder="–"
          aria-invalid={error || undefined}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onChange(digits(e.target.value).replace(/[^\d.]/g, ""))}
          className={cx("num focus-ring h-12 w-full min-w-0 rounded-[14px] bg-transparent text-center text-[24px] font-bold", answered ? "text-white outline-white!" : "text-ink placeholder:text-ink-3")}
        />
        <button type="button" className={button} onClick={() => step(1)} aria-label={`زيادة ${f.label_ar || f.label_en}`}>
          <Plus className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
}

/* ---------- Readings, text, choices ---------- */

/** Where a reading falls: the normal range is the blue stretch, the drop is the reading. */
function RangeGauge({ f, value }: { f: Field; value: number }) {
  if (f.min == null || f.max == null) return null;
  const span = f.max - f.min || 1;
  const from = f.min - span * 0.5;
  const at = Math.min(1, Math.max(0, (value - from) / (span * 2)));
  const out = value < f.min || value > f.max;
  return (
    <div className="relative mt-3 h-7" dir="ltr" aria-hidden>
      <div className="absolute inset-x-0 top-3 h-2 rounded-full bg-danger/25" />
      <div className="absolute inset-x-1/4 top-3 h-2 rounded-full bg-teal" />
      <motion.div className="absolute inset-x-0 top-0" initial={false} animate={{ x: `${at * 100}%` }} transition={{ type: "spring", stiffness: 260, damping: 28 }}>
        <span className={cx("absolute -left-3.5 top-0 block h-7 w-7 rotate-45 rounded-full rounded-tl-[4px] shadow-md ring-[3px] ring-white", out ? "bg-danger" : "bg-blue")} />
      </motion.div>
    </div>
  );
}

export function FieldInput({ f, value, error, photo, onChange, onPhoto }: FieldProps) {
  const camera = useCamera(onPhoto);
  const id = `f-${f.key}`;
  const range = rangeLabel(f);
  const text = value === undefined || value === null ? "" : String(value);
  const reading = f.type === "number" && text !== "" ? Number(text) : null;
  const out = isOutOfRange(f, value ?? null);
  const name = (
    <>
      <Name f={f} className="text-[16px] font-semibold text-ink" />
      {!f.required && <span className="text-[13px] font-normal">اختياري</span>}
    </>
  );

  return (
    <div className="scroll-in">
      <div className="flex items-end justify-between gap-3">
        {f.type === "yesno" ? (
          <p id={`${id}-l`} className="label">
            {name}
          </p>
        ) : (
          <label htmlFor={id} className="label">
            {name}
          </label>
        )}
        {range && (
          <p className="mb-1.5 shrink-0 text-[13.5px] text-ink-2">
            الطبيعي{" "}
            <bdi dir="ltr" className="num font-semibold">
              {range}
            </bdi>
          </p>
        )}
      </div>

      {f.type === "number" && (
        <>
          <div className="relative" dir="ltr">
            <input
              id={id}
              className="field num h-[62px] text-center text-[26px] font-bold"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.0"
              value={text}
              aria-invalid={error || undefined}
              aria-describedby={`${id}-m`}
              onChange={(e) => onChange(digits(e.target.value).replace(",", ".").replace("٫", ".").replace(/[^\d.-]/g, ""))}
            />
            {f.unit && <span className="num pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-[17px] text-ink-2">{f.unit}</span>}
          </div>
          {reading !== null && !Number.isNaN(reading) && <RangeGauge f={f} value={reading} />}
        </>
      )}
      {f.type === "text" && (
        <input id={id} dir="auto" className="field" value={text} aria-invalid={error || undefined} aria-describedby={`${id}-m`} onChange={(e) => onChange(e.target.value)} />
      )}
      {f.type === "select" && (
        <select id={id} className="field" value={text} aria-invalid={error || undefined} aria-describedby={`${id}-m`} onChange={(e) => onChange(e.target.value)}>
          <option value="">اختر · Select</option>
          {f.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      )}
      {f.type === "yesno" && (
        <div id={id} tabIndex={-1} className="grid grid-cols-2 gap-2 outline-none" role="radiogroup" aria-labelledby={`${id}-l`}>
          {[
            { v: true, ar: "نعم", en: "Yes", on: "bg-green text-white" },
            { v: false, ar: "لا", en: "No", on: "bg-danger text-white" },
          ].map((o) => (
            <button
              type="button"
              key={o.en}
              role="radio"
              aria-checked={value === o.v}
              onClick={() => {
                onChange(o.v);
                if (o.v && f.photo && !photo) camera.open();
              }}
              className={cx("btn tap", value === o.v ? o.on : "btn-ghost")}
            >
              <Bi ar={o.ar} en={o.en} />
            </button>
          ))}
        </div>
      )}

      {f.photo && (
        <>
          {camera.input}
          <PhotoSlot needed={value === true} src={photo} onOpen={camera.open} />
        </>
      )}
      <div id={`${id}-m`} aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {error ? (
            <Message key="error" tone="danger" ar={f.photo && value === true ? "التقط الصورة" : "هذا الحقل مطلوب"} en={f.photo && value === true ? "Take a photo" : "Required"} />
          ) : reading !== null && range ? (
            out ? (
              <Message key="out" tone="danger" ar="خارج المدى الطبيعي، سيُرفع للمراجعة" en="Outside the normal range" />
            ) : (
              <Message key="ok" tone="ok" ar="ضمن المدى الطبيعي" en="Within normal range" />
            )
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Message({ tone, ar, en }: { tone: "ok" | "danger"; ar: string; en: string }) {
  const Icon = tone === "ok" ? CircleCheck : CircleAlert;
  return (
    <motion.p
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.24, ease: EASE }}
      className={cx("flex items-start gap-1.5 pt-2 text-[14px] font-semibold leading-snug", tone === "ok" ? "text-green" : "text-danger")}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        {ar}{" "}
        <span lang="en" className="en inline-block text-[13px]">
          {en}
        </span>
      </span>
    </motion.p>
  );
}
