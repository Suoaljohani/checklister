"use client";

import { useState } from "react";
import { LogOut, Pencil, Signature, UserRound } from "lucide-react";
import { Bi } from "@/components/bi";
import { Modal } from "@/components/modal";
import { clearSavedSignature, getSavedSignature, type Staff, type StaffMode } from "@/components/staff";

/** The signed-in person, in the top bar: their saved signature, and the way out. */
export function AccountButton({ staff, mode, onLeave }: { staff: Staff; mode: StaffMode; onLeave: () => void }) {
  const [open, setOpen] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);

  return (
    <>
      <button
        className="btn btn-ghost btn-sm tap max-w-[42vw]"
        aria-haspopup="dialog"
        onClick={() => {
          setSignature(getSavedSignature(staff.name));
          setOpen(true);
        }}
      >
        <UserRound className="h-5 w-5 shrink-0" strokeWidth={1.8} />
        <bdi className="truncate">{staff.name.split(" ")[0]}</bdi>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={<bdi>{staff.name}</bdi>}>
        {staff.no && (
          <p className="-mt-2 text-ink-2">
            <Bi ar="الرقم الوظيفي" en="Employee no." /> <span className="num font-semibold text-ink">{staff.no}</span>
          </p>
        )}
        {signature && (
          <div className="cell mt-4 flex items-center gap-4 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from this phone */}
            <img src={signature} alt="توقيعك المحفوظ" className="h-14 w-24 object-contain" />
            <p className="flex-1 text-[15px] leading-snug">
              توقيعك محفوظ على هذا الجوال
              <span lang="en" className="en block text-[13px] text-ink-2">
                Saved on this phone
              </span>
            </p>
            <button
              className="btn btn-danger btn-sm tap"
              onClick={() => {
                clearSavedSignature();
                setSignature(null);
              }}
            >
              <Signature className="h-4 w-4" /> حذف
            </button>
          </div>
        )}
        <button
          className="btn btn-ghost tap mt-4 w-full"
          onClick={() => {
            setOpen(false);
            onLeave();
          }}
        >
          {mode === "accounts" ? <LogOut className="h-5 w-5" /> : <Pencil className="h-5 w-5" />}
          {mode === "accounts" ? <Bi ar="تسجيل الخروج" en="Sign out" /> : <Bi ar="لست أنت؟ غيّر الاسم" en="Not you?" />}
        </button>
      </Modal>
    </>
  );
}
