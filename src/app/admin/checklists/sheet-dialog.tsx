"use client";

import { useState } from "react";
import { FileText, LoaderCircle, QrCode } from "lucide-react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import type { Checklist, Department } from "@/lib/types";
import { useFeedback } from "../feedback";
import type { QrKind } from "./qr-card";

const KINDS = [
  { kind: "open", ar: "رموز فتح القوائم", en: "Open checklist", about: "للموظفين: المسح يفتح القائمة لتعبئتها.", icon: QrCode },
  { kind: "report", ar: "رموز التقارير", en: "Reports", about: "للمشرفين: المسح يفتح آخر تقرير بصيغة PDF.", icon: FileText },
] as const;

/** One PDF with the codes of every visible checklist. */
export function SheetDialog({ checklists, departments, onClose }: { checklists: Checklist[]; departments: Department[]; onClose: () => void }) {
  const { ok, fail } = useFeedback();
  const [making, setMaking] = useState<{ kind: QrKind; done: number; total: number } | null>(null);

  async function make(kind: QrKind) {
    setMaking({ kind, done: 0, total: 0 });
    try {
      const { downloadQrSheet } = await import("./qr-sheet");
      const count = await downloadQrSheet(checklists, departments, kind, (done, total) => setMaking({ kind, done, total }));
      if (count) ok(`نزل الملف وفيه ${count} رمزًا`, `${count} codes downloaded`);
      else fail("لا توجد قوائم ظاهرة");
    } catch (e) {
      console.error(e);
      fail("تعذّر تجهيز الملف");
    } finally {
      setMaking(null);
    }
  }

  return (
    <Modal open onClose={() => !making && onClose()} title={<Bi ar="كل الرموز في ملف واحد" en="All QR codes" />}>
      <p className="hint mb-4">9 رموز في كل صفحة A4 بالألوان مع خطوط القص. اطبعه بمقاس 100%.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {KINDS.map(({ kind, ar, en, about, icon: Icon }) => {
          const mine = making?.kind === kind;
          return (
            <button key={kind} className="cell tap focus-ring flex min-h-[132px] flex-col items-start gap-1 bg-white/80 p-4 text-start disabled:opacity-60" onClick={() => make(kind)} disabled={!!making}>
              {mine ? <LoaderCircle className="h-6 w-6 animate-spin text-blue" /> : <Icon className="h-6 w-6 text-blue" strokeWidth={1.8} />}
              <Bi ar={ar} en={en} className="mt-1 justify-start! text-[16px] font-bold" />
              <span className="text-[14px] text-ink-2" role={mine ? "status" : undefined}>
                {mine && making.total ? (
                  <>
                    جارٍ التجهيز{" "}
                    <span className="num" dir="ltr">
                      {making.done}/{making.total}
                    </span>
                  </>
                ) : (
                  about
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
