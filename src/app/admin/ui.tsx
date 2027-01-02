"use client";

import { useId } from "react";
import { ChevronLeft, ChevronRight, Search, type LucideIcon } from "lucide-react";
import { Bi } from "@/components/bi";
import { PageMotion } from "@/components/page-motion";
import { currentMonth, cx, monthName } from "@/lib/utils";

/** Frame of every admin page: heading, its actions, then the content. */
export function Page({
  ar,
  en,
  status,
  actions,
  children,
}: {
  ar: string;
  en: string;
  /** A small note beside the heading. */
  status?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PageMotion>
      <main className="min-w-0 pb-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-2 lg:mb-7 lg:pt-8">
          <div>
            <h1 className="text-[30px] font-bold leading-tight lg:text-[38px]">{ar}</h1>
            <p lang="en" className="en text-[16px] text-ink-2 lg:text-[18px]">
              {en}
            </p>
          </div>
          {status}
          {actions && <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1">{actions}</div>}
        </div>
        {children}
      </main>
    </PageMotion>
  );
}

/** A labelled control. The label names the control inside it. */
export function Field({ ar, en, hint, className, children }: { ar: string; en: string; hint?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label>
        <span className="label">
          <Bi ar={ar} en={en} />
        </span>
        {children}
      </label>
      {hint && <p className="hint mt-1.5">{hint}</p>}
    </div>
  );
}

/** A labelled group of buttons or boxes. */
export function Group({ ar, en, hint, className, children }: { ar: string; en: string; hint?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className={className}>
      <p id={id} className="label">
        <Bi ar={ar} en={en} />
      </p>
      {children}
      {hint && <p className="hint mt-1.5">{hint}</p>}
    </div>
  );
}

export function Toggle({
  ar,
  en,
  hint,
  checked,
  onChange,
  className,
}: {
  ar: React.ReactNode;
  en: string;
  hint?: React.ReactNode;
  checked: boolean;
  onChange: (on: boolean) => void;
  className?: string;
}) {
  return (
    <label className={cx("flex min-h-11 cursor-pointer items-center gap-3", className)}>
      <input type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug">
        <Bi ar={ar} en={en} className="justify-start!" />
        {hint && <span className="hint block font-normal">{hint}</span>}
      </span>
    </label>
  );
}

export function IconButton({
  label,
  icon: Icon,
  danger,
  className,
  children,
  ...rest
}: { label: string; icon: LucideIcon; danger?: boolean } & React.ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} title={label} className={cx("btn btn-sm btn-icon tap shrink-0", danger ? "btn-danger" : "btn-ghost", className)} {...rest}>
      <Icon className="h-[19px] w-[19px]" strokeWidth={1.9} />
      {children}
    </button>
  );
}

export function SearchField({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cx("relative", className)}>
      <Search className="pointer-events-none absolute start-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-3" strokeWidth={2} />
      <input type="search" enterKeyHint="search" className="field sm ps-11!" placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/** Month by month with the arrows, or any month by tapping its name. */
export function MonthStep({ value, onChange, className }: { value: string; onChange: (m: string) => void; className?: string }) {
  const step = (by: number) => {
    const [y, m] = value.split("-").map(Number);
    onChange(new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7));
  };
  return (
    <div className={cx("flex h-[46px] items-center rounded-[21px] rounded-ss-[6px] border border-[rgba(11,74,124,.42)] bg-white/80", className)}>
      <button type="button" className="tap focus-ring grid h-full w-11 shrink-0 place-items-center rounded-[20px]" onClick={() => step(-1)} aria-label="الشهر السابق">
        <ChevronRight className="h-5 w-5" />
      </button>
      <span className="relative min-w-0 flex-1 text-center">
        <Bi ar={monthName(value, "ar")} en={monthName(value, "en")} className="text-[15px] font-semibold" />
        <input
          type="month"
          aria-label="الشهر"
          max={currentMonth()}
          value={value}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker?.()}
          className="focus-ring absolute -inset-y-2 inset-x-0 w-full cursor-pointer rounded-[14px] text-[16px] opacity-0 focus-visible:opacity-100 focus-visible:bg-white"
        />
      </span>
      <button
        type="button"
        className="tap focus-ring grid h-full w-11 shrink-0 place-items-center rounded-[20px] disabled:opacity-35"
        onClick={() => step(1)}
        disabled={value >= currentMonth()}
        aria-label="الشهر التالي"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
    </div>
  );
}

/** Says whether the numbers on the page are following along. */
export function LiveTag({ error }: { error: boolean }) {
  return (
    <span className={cx("glass flex min-h-11 items-center gap-2.5 px-4 text-[14px] font-semibold [--r:22px] [--tight:7px]", error && "text-danger")} role="status">
      <span className={cx("pulse-dot", error && "bg-danger!")} />
      {error ? <Bi ar="انقطع الاتصال" en="Reconnecting" /> : <Bi ar="مباشر" en="Live" />}
    </span>
  );
}

export function Empty({ ar, en }: { ar: string; en: string }) {
  return (
    <p className="glass px-6 py-12 text-center text-[16px] font-semibold text-ink-2">
      <Bi ar={ar} en={en} />
    </p>
  );
}

export function LoadError({ children }: { children?: React.ReactNode }) {
  return (
    <p role="alert" className="glass mb-4 p-5 text-[15px] font-semibold text-danger">
      {children ?? <Bi ar="تعذّر التحميل" en="Could not load" />}
    </p>
  );
}

/** Buttons at the foot of a dialog, with what went wrong above them. */
export function DialogActions({ error, children }: { error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-wrap justify-end gap-2">
      {error && (
        <p role="alert" className="basis-full pb-1 text-[14.5px] font-semibold text-danger">
          {error}
        </p>
      )}
      {children}
    </div>
  );
}
