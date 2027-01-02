"use client";

import { useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { KeyRound, LoaderCircle, Lock } from "lucide-react";
import { Bi } from "@/components/bi";
import { Icon } from "@/components/icon";
import { errorText } from "@/lib/messages";
import type { LockedList } from "./use-checklist";

/** A locked checklist opens with the employee's own password, every time. */
export function LockScreen({
  id,
  locked: { checklist: c, accounts },
  staffName,
  onUnlocked,
  onSignIn,
}: {
  id: string;
  locked: LockedList;
  staffName?: string;
  onUnlocked: (token: string) => Promise<void>;
  onSignIn: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/public/checklists/${id}/unlock`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401 && j.signin) return onSignIn();
      if (!r.ok) throw new Error(errorText(j.error, "كلمة المرور غير صحيحة"));
      await onUnlocked(j.token);
    } catch (x) {
      setError((x as Error).message);
      setPassword("");
      shake.start({ x: [0, -7, 6, -4, 2, 0], transition: { duration: 0.4 } });
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="glass mx-auto mt-4 max-w-md p-6 [--r:38px] sm:mt-10 sm:p-8">
      <span className="petal-shape relative grid h-20 w-20 place-items-center bg-white/80 text-blue [--r:30px] [--tight:9px]">
        <Icon name={c.icon} className="h-9 w-9" />
        <span className="absolute -bottom-1.5 -end-1.5 grid h-8 w-8 place-items-center rounded-full bg-blue text-white ring-4 ring-white">
          <Lock className="h-4 w-4" strokeWidth={2.4} />
        </span>
      </span>
      <h1 className="mt-5 text-[23px] font-bold leading-[1.4]">{c.title_ar.trim() || c.title_en}</h1>
      {c.title_ar.trim() && (
        <p lang="en" className="en text-[15px] text-ink-2">
          {c.title_en}
        </p>
      )}
      {accounts ? (
        <motion.form animate={shake} onSubmit={submit} className="mt-4 grid gap-4">
          <p className="text-[15.5px] text-ink-2">
            قائمة مقفلة. أدخل كلمة مرورك
            {staffName && (
              <>
                {" "}
                يا <bdi className="font-semibold text-ink">{staffName}</bdi>
              </>
            )}{" "}
            لفتحها.
          </p>
          <div>
            <label htmlFor="unlock" className="label">
              <Bi ar="كلمة المرور" en="Password" />
            </label>
            <input
              id="unlock"
              ref={input}
              className="field text-right"
              dir="ltr"
              type="password"
              autoComplete="current-password"
              enterKeyHint="go"
              autoFocus
              value={password}
              aria-invalid={!!error}
              aria-describedby="unlock-error"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <p id="unlock-error" role="alert" className="text-[14px] font-semibold text-danger empty:hidden">
            {error}
          </p>
          <button className="btn btn-primary tap" disabled={busy || !password}>
            {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />}
            <Bi ar="فتح القائمة" en="Open checklist" />
          </button>
          <button type="button" className="tap focus-ring min-h-11 rounded-2xl text-[15px] font-semibold text-sky" onClick={onSignIn}>
            ليس حسابك؟ ادخل بحسابك
          </button>
        </motion.form>
      ) : (
        <p className="cell mt-5 p-4 text-[15px] leading-relaxed text-warn">
          <b>هذه القائمة تحتاج حساب موظف.</b> اطلب من الإدارة إنشاء حسابك ثم سجّل الدخول.
          <span lang="en" className="en mt-1 block text-[13.5px]">
            Ask the admin to create your account, then sign in.
          </span>
        </p>
      )}
    </main>
  );
}
