"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, LoaderCircle, Printer } from "lucide-react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import type { Checklist, Department } from "@/lib/types";
import { checklistLink, drawQrCard, fileName, printImage, reportLink, type QrKind } from "./qr-card";

const COPIED_MS = 1800;

const TEXT: Record<QrKind, { ar: string; en: string; about: string }> = {
  open: { ar: "رمز فتح القائمة", en: "QR code", about: "اطبعه وضعه في مكان الفحص. يمسحه الموظف بكاميرا الجوال فتفتح القائمة مباشرة." },
  report: {
    ar: "رمز التقرير",
    en: "Report QR code",
    about: "المسح يفتح تقرير هذا الشهر بصيغة PDF محدّثًا لحظة المسح. أي شخص معه هذا الرمز يقدر يشوف التقرير، فأعطه للمشرفين فقط.",
  },
};

/** The printable card of one checklist. Mount it with a new key for each code. */
export function QrDialog({ checklist, department, kind, onClose }: { checklist: Checklist; department?: Department; kind: QrKind; onClose: () => void }) {
  const [card, setCard] = useState<{ png: string; link: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const link = kind === "report" ? await reportLink(checklist) : checklistLink(checklist);
      const png = await drawQrCard(checklist, department, kind, link);
      if (live) setCard({ png, link });
    })().catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [checklist, department, kind]);

  async function copy() {
    if (!card) return;
    await navigator.clipboard.writeText(card.link);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={<Bi ar={TEXT[kind].ar} en={TEXT[kind].en} />}
      footer={
        <div className="grid flex-1 grid-cols-3 gap-2 [&>*]:px-2">
          <button className="btn btn-ghost tap" onClick={() => copy().catch(() => {})} disabled={!card}>
            {copied ? <Check className="h-[18px] w-[18px]" /> : <Copy className="h-[18px] w-[18px]" />} {copied ? "نُسخ" : "الرابط"}
          </button>
          <button className="btn btn-ghost tap" onClick={() => card && printImage(card.png, checklist.title_en)} disabled={!card}>
            <Printer className="h-[18px] w-[18px]" /> طباعة
          </button>
          {card ? (
            <a className="btn btn-primary tap" href={card.png} download={fileName(checklist, kind)}>
              <Download className="h-[18px] w-[18px]" /> تنزيل
            </a>
          ) : (
            <button className="btn btn-primary" disabled>
              <Download className="h-[18px] w-[18px]" /> تنزيل
            </button>
          )}
        </div>
      }
    >
      <p className="hint mb-4">{TEXT[kind].about}</p>
      <div className="grid min-h-[50dvh] place-items-center">
        {card && (
          // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser
          <img src={card.png} alt={`${TEXT[kind].ar}: ${checklist.title_en}`} className="h-auto max-h-[54dvh] w-auto rounded-[10px] shadow-[0_26px_44px_-24px_rgba(8,41,74,.6)]" />
        )}
        {!card && !failed && <LoaderCircle className="h-8 w-8 animate-spin text-blue" aria-label="جارٍ التجهيز" />}
        {failed && (
          <p role="alert" className="font-semibold text-danger">
            <Bi ar="تعذّر تجهيز الرمز" en="Could not make the code" />
          </p>
        )}
      </div>
    </Modal>
  );
}
