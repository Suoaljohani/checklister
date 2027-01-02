"use client";

import { useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Bi } from "@/components/bi";
import type { Staff, StaffMode } from "@/components/staff";
import { digits } from "@/lib/digits";

/**
 * Who is checking. With staff accounts: employee number and password.
 * Without them, staff only type their name.
 */
export function SignIn({
  mode,
  staff,
  onAccount,
  onName,
}: {
  mode: StaffMode;
  staff: Staff | null;
  onAccount: (no: string, password: string) => Promise<void>;
  onName: (s: Staff) => void;
}) {
  const [name, setName] = useState(staff?.name ?? "");
  const [no, setNo] = useState(mode === "open" ? (staff?.no ?? "") : "");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const second = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();

  function refuse(message: string, field = first) {
    setError(message);
    shake.start({ x: [0, -7, 6, -4, 2, 0], transition: { duration: 0.4 } });
    field.current?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "open") {
      if (!name.trim()) return refuse("اكتب اسمك · Enter your name");
      return onName({ name: name.trim(), no: no.trim() });
    }
    if (!no.trim()) return refuse("أدخل رقمك الوظيفي · Enter your employee number");
    if (!password) return refuse("أدخل كلمة المرور · Enter your password", second);
    setBusy(true);
    try {
      await onAccount(no.trim(), password);
    } catch (x) {
      setBusy(false);
      refuse((x as Error).message);
    }
  }

  const number = (
    <div>
      <label htmlFor="no" className="label">
        {mode === "open" ? <Bi ar="الرقم الوظيفي (اختياري)" en="Employee no." /> : <Bi ar="الرقم الوظيفي" en="Employee no." />}
      </label>
      <input
        id="no"
        ref={mode === "open" ? second : first}
        className="field num text-right"
        dir="ltr"
        inputMode="numeric"
        autoComplete="username"
        enterKeyHint={mode === "open" ? "done" : "next"}
        value={no}
        aria-invalid={!!error && mode === "accounts"}
        onChange={(e) => setNo(digits(e.target.value))}
      />
    </div>
  );

  return (
    <motion.form animate={shake} onSubmit={submit} noValidate className="grid gap-4">
      {mode === "open" ? (
        <>
          <div>
            <label htmlFor="name" className="label">
              <Bi ar="الاسم" en="Your name" />
            </label>
            <input
              id="name"
              ref={first}
              className="field"
              dir="auto"
              autoComplete="name"
              enterKeyHint="next"
              value={name}
              aria-invalid={!!error}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {number}
        </>
      ) : (
        <>
          {number}
          <div>
            <label htmlFor="pw" className="label">
              <Bi ar="كلمة المرور" en="Password" />
            </label>
            <div className="relative">
              <input
                id="pw"
                ref={second}
                type={shown ? "text" : "password"}
                dir="ltr"
                className="field pl-14 text-right"
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="go"
                value={password}
                aria-invalid={!!error}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShown((v) => !v)}
                aria-label={shown ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                aria-pressed={shown}
                className="tap focus-ring absolute inset-y-0 left-1 grid w-12 place-items-center rounded-[20px] text-ink-2"
              >
                {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </>
      )}
      <p role="alert" className="text-[14px] font-semibold leading-snug text-danger empty:hidden">
        {error}
      </p>
      <button className="btn btn-primary tap w-full" disabled={busy}>
        {busy && <LoaderCircle className="h-5 w-5 animate-spin" />}
        <Bi ar={mode === "open" ? "متابعة" : "دخول"} en={mode === "open" ? "Continue" : "Sign in"} />
      </button>
    </motion.form>
  );
}
