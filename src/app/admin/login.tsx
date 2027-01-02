"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";
import { PETALS } from "@/components/star/layers";
import { Sculpture } from "@/components/star/sculpture";
import { useTilt } from "@/components/star/use-tilt";
import { api } from "./use-data";

/** The star stands behind the glass form, and every character typed fills one more petal. */
export function Login({ onDone }: { onDone: () => void }) {
  const { tilt, handlers } = useTilt();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/login", "POST", { password });
      onDone();
    } catch (x) {
      setError((x as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-8">
      <div className="mx-auto w-[min(80vw,340px)]" {...handlers}>
        {/* Travels to its place on the dashboard once the password is accepted. */}
        <ViewTransition name="star" share="morph" default="none">
          <Sculpture levels={PETALS.map((_, i) => (password.length > i ? 1 : 0))} width="min(80vw, 340px)" tilt={tilt} bloom />
        </ViewTransition>
      </div>
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 0.25 }}
        className="glass glass-live z-10 -mt-20 p-6 [--r:40px] sm:p-7"
      >
        <h1 className="text-[27px] font-bold leading-tight">لوحة الإدارة</h1>
        <p lang="en" className="en text-[16px] text-ink-2">
          Admin panel
        </p>

        <label htmlFor="pw" className="label mt-6">
          <Bi ar="كلمة المرور" en="Password" />
        </label>
        <input
          id="pw"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          enterKeyHint="go"
          className="field"
          value={password}
          aria-invalid={!!error}
          aria-describedby={error ? "pw-error" : undefined}
          onChange={(e) => setPassword(e.target.value)}
        />
        <AnimatePresence initial={false}>
          {error && (
            <motion.p
              id="pw-error"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.24, ease: EASE }}
              className="pt-2 text-[14.5px] font-semibold text-danger"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button className="btn btn-primary tap mt-5 w-full" disabled={busy || !password}>
          {busy && <LoaderCircle className="h-5 w-5 animate-spin" />}
          <Bi ar="دخول" en="Sign in" />
        </button>
        <Link href="/" className="tap focus-ring mx-auto mt-3 flex min-h-11 w-fit items-center gap-2 rounded-2xl px-3 text-[15px] font-semibold text-sky">
          <ArrowRight className="h-4 w-4" />
          <Bi ar="رجوع للقوائم" en="Back to checklists" />
        </Link>
      </motion.form>
    </main>
  );
}
