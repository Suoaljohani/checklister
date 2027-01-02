"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, FileText, Lock, LockOpen, Pencil, QrCode, Trash2, type LucideIcon } from "lucide-react";
import { Icon } from "@/components/icon";
import { EASE } from "@/components/motion";
import { counted } from "@/lib/arabic";
import { shiftsOf } from "@/lib/shifts";
import type { Checklist } from "@/lib/types";
import { cx } from "@/lib/utils";
import { Row, RowMark } from "../list";
import { IconButton } from "../ui";
import type { QrKind } from "./qr-card";

type Props = {
  c: Checklist;
  first: boolean;
  last: boolean;
  onMove: (by: -1 | 1) => void;
  onQr: (kind: QrKind) => void;
  onEdit: () => void;
  onLock: () => void;
  onShow: () => void;
  onRemove: () => void;
};

export function ChecklistRow({ c, first, last, onMove, onQr, onEdit, onLock, onShow, onRemove }: Props) {
  const [open, setOpen] = useState(false);
  const shifts = shiftsOf(c);
  const items = c.fields.filter((f) => f.type !== "heading").length;
  return (
    <Row off={!c.active} className="p-4">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-3">
        <RowMark>
          <Icon name={c.icon} className="h-6 w-6" strokeWidth={1.8} />
        </RowMark>
        <div data-dim className="min-w-0 flex-[1_1_200px] leading-snug">
          <p className="text-[16px] font-bold">{c.title_ar || c.title_en}</p>
          {c.title_ar && (
            <p lang="en" className="en text-[14px] text-ink-2">
              {c.title_en}
            </p>
          )}
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="tag bg-white/80 text-ink-2">{counted(items, "بند واحد", "بندان", "بنود", "بندًا")}</span>
            {shifts && <span className="tag num bg-blue/10 text-sky">{shifts.map((w) => w.code).join(" ")}</span>}
            {c.locked && (
              <span className="tag bg-[#fff0cf] text-warn">
                <Lock className="h-3.5 w-3.5" /> مقفلة
              </span>
            )}
            {!c.active && (
              <span className="tag bg-ink/10 text-ink">
                <EyeOff className="h-3.5 w-3.5" /> مخفية
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-1.5 max-sm:w-full">
          <IconButton label="رمز فتح القائمة" icon={QrCode} data-qr="open" onClick={() => onQr("open")} />
          <IconButton label="رمز آخر تقرير" icon={QrCode} data-qr="report" onClick={() => onQr("report")}>
            <FileText className="absolute bottom-1 end-1 h-4 w-4 rounded-[5px] bg-blue p-0.5 text-white" strokeWidth={2.6} />
          </IconButton>
          <IconButton label="تعديل القائمة" icon={Pencil} onClick={onEdit} />
          <IconButton label="خيارات أخرى" icon={ChevronDown} aria-expanded={open} className={cx("max-sm:ms-auto [&>svg]:transition-transform [&>svg]:duration-200", open && "[&>svg]:rotate-180")} onClick={() => setOpen(!open)} />
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: EASE }}
            className="-mx-4 overflow-hidden px-4"
          >
            <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-line pb-1 pt-3.5">
              <Option icon={ArrowUp} text="لأعلى" disabled={first} onClick={() => onMove(-1)} />
              <Option icon={ArrowDown} text="لأسفل" disabled={last} onClick={() => onMove(1)} />
              <Option icon={c.locked ? LockOpen : Lock} text={c.locked ? "فتح القفل" : "قفل"} onClick={onLock} />
              <Option icon={c.active ? EyeOff : Eye} text={c.active ? "إخفاء" : "إظهار"} onClick={onShow} />
              <Option icon={Trash2} text="حذف" onClick={onRemove} className="text-danger!" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Row>
  );
}

function Option({ icon: Icon, text, className, ...rest }: { icon: LucideIcon; text: string } & React.ComponentProps<"button">) {
  return (
    <button type="button" className={cx("chip tap disabled:opacity-40", className)} {...rest}>
      <Icon className="h-4 w-4" strokeWidth={2} /> {text}
    </button>
  );
}
