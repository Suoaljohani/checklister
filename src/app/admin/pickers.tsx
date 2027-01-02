"use client";

import { Check } from "lucide-react";
import { Icon, ICONS } from "@/components/icon";
import { cx } from "@/lib/utils";

const ICON_NAMES = Object.keys(ICONS);

export function IconPicker({ value, onChange }: { value?: string; onChange: (name: string) => void }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">
      {ICON_NAMES.map((name) => (
        <button key={name} type="button" className="chip tap px-0!" aria-label={name} aria-pressed={value === name} onClick={() => onChange(name)}>
          <Icon name={name} className="h-5 w-5" strokeWidth={1.8} />
        </button>
      ))}
    </div>
  );
}

export function Swatches({ colors, value, onChange }: { colors: readonly string[]; value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          className="tap focus-ring grid h-11 w-11 place-items-center rounded-[18px] rounded-ss-[6px] shadow-[inset_0_0_0_1px_rgba(8,41,74,.25)]"
          style={{ background: c }}
          aria-label={`لون ${c}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
        >
          {value === c && (
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-ink">
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Several choices out of a short list. */
export function MultiPick<T extends string | number>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: React.ReactNode }[];
  value: readonly T[];
  onChange: (v: T[]) => void;
  className?: string;
}) {
  return (
    <div className={cx("grid gap-1.5", className)}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            className="chip tap px-1!"
            aria-pressed={on}
            // Stays in the order of the options, whatever order they are picked in.
            onClick={() => onChange(options.map((x) => x.value).filter((v) => (v === o.value ? !on : value.includes(v))))}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
