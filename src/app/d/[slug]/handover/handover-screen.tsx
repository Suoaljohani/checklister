"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Check, LoaderCircle, LogIn, LogOut, RefreshCw } from "lucide-react";
import { HospitalBadge } from "@/components/brand";
import { useNow } from "@/components/clock";
import { EASE, Rise } from "@/components/motion";
import { hasStoredStaff, useStaff } from "@/components/staff";
import type { HandoverView } from "@/lib/handover";
import type { HandoverRole } from "@/lib/types";
import { cx, zoned } from "@/lib/utils";

type Msg = { en: string; ar: string };
const OFFLINE: Msg = { en: "No connection. Try again.", ar: "لا يوجد اتصال. حاول مرة أخرى." };

export function HandoverScreen() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { staff, ready, mode } = useStaff();
  const [h, setH] = useState<HandoverView | null | undefined>(undefined);
  const [err, setErr] = useState<Msg | null>(null);
  const [unavailable, setUnavailable] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);
  // Answers can arrive out of order; a poll sent before an action must not undo its result.
  const seq = useRef(0);

  const load = useCallback(async () => {
    const n = ++seq.current;
    try {
      const r = await fetch("/api/handover", { cache: "no-store" });
      const j = await r.json();
      if (n !== seq.current) return;
      if (!r.ok) return setUnavailable({ en: j.error, ar: j.error_ar });
      setUnavailable(null);
      setH(j.handover);
    } catch {
      // A missed poll is retried in a moment.
    }
  }, []);

  const act = useCallback(async (body: Record<string, string>) => {
    seq.current++;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/handover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      seq.current++;
      if (!r.ok) {
        setErr({ en: j.error, ar: j.error_ar });
        return false;
      }
      setH(j.handover);
      setAgain(false);
      return true;
    } catch {
      setErr(OFFLINE);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (ready && mode === "accounts" && !staff && !hasStoredStaff()) router.replace(`/d/${slug}?next=handover`);
  }, [ready, mode, staff, router, slug]);

  // Follow the other phone while this one is open.
  const finished = !!h?.completed_at;
  useEffect(() => {
    if (!ready || !staff || finished || busy) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the current state from the server
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 2500);
    return () => clearInterval(t);
  }, [ready, staff, finished, busy, load]);

  let body: React.ReactNode;
  if (ready && mode === "open")
    body = <Notice m={{ en: "Shift endorsement needs staff accounts. Ask the admin to create yours.", ar: "تسليم الشفت يحتاج حسابات موظفين. اطلب من الأدمن إنشاء حسابك." }} />;
  else if (unavailable) body = <Notice m={unavailable} />;
  else if (!ready || !staff || h === undefined) body = <div className="glass h-64 animate-pulse" />;
  else if (!h || again) body = <ChooseRole busy={busy} err={err} onPick={(role) => act({ action: "start", role, department: slug })} />;
  else if (h.completed_at) body = <Complete h={h} me={staff.name} slug={slug} onAgain={() => setAgain(true)} />;
  else body = <Exchange key={h.id} h={h} busy={busy} err={err} act={act} />;

  return (
    <main className="mx-auto w-full max-w-lg px-4 pb-10 pt-[max(16px,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3 py-4">
        <Link href={`/d/${slug}`} className="btn btn-ghost btn-sm btn-icon" aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-[20px] font-semibold leading-tight">Shift endorsement</h1>
          <p className="text-[14px] text-ink-3">تسليم واستلام الشفت</p>
        </div>
        <HospitalBadge size={34} />
      </header>
      {body}
      <p className="mt-6 text-center text-[13px] text-ink-2">
        © <span className="num">2026</span> · Shift endorsement by <span className="font-semibold text-sky">Nalanazi125</span>
      </p>
    </main>
  );
}

function Notice({ m }: { m: Msg }) {
  return (
    <div className="glass p-6 text-center">
      <p className="text-[16px] font-semibold">{m.en}</p>
      <p className="mt-2 text-[15px] text-ink-2" dir="rtl">
        {m.ar}
      </p>
    </div>
  );
}

function ErrorText({ err }: { err: Msg | null }) {
  if (!err) return null;
  return (
    <div className="rounded-xl bg-danger/10 px-4 py-3 text-[14px] text-danger" role="alert">
      <p>{err.en}</p>
      <p className="mt-0.5" dir="rtl">
        {err.ar}
      </p>
    </div>
  );
}

function ChooseRole({ busy, err, onPick }: { busy: boolean; err: Msg | null; onPick: (r: HandoverRole) => void }) {
  const roles = [
    { role: "out" as const, icon: LogOut, en: "I'm finishing my shift", ar: "أسلّم الشفت", tint: "from-[#E9A23B] to-[#E0475B]" },
    { role: "in" as const, icon: LogIn, en: "I'm starting my shift", ar: "أستلم الشفت", tint: "from-teal to-blue" },
  ];
  return (
    <div className="flex flex-col gap-3">
      <ErrorText err={err} />
      {roles.map((x, i) => (
        <Rise key={x.role} i={i}>
          <button onClick={() => onPick(x.role)} disabled={busy} className="glass glass-hover focus-ring flex w-full items-center gap-4 p-5 text-left disabled:opacity-60">
            <span className={cx("grid h-14 w-14 shrink-0 place-items-center rounded-[18px] bg-gradient-to-br text-white", x.tint)}>
              <x.icon className="h-7 w-7" strokeWidth={1.8} />
            </span>
            <span>
              <span className="block text-[18px] font-semibold">{x.en}</span>
              <span className="block text-[16px] text-ink-2">{x.ar}</span>
            </span>
          </button>
        </Rise>
      ))}
      <p className="px-1 pt-1 text-[13px] leading-6 text-ink-3">
        Both nurses open this page on their own phones. Each gets a code, and each types the other&apos;s code.
        <span className="block" dir="rtl">
          يفتح كل موظف هذه الصفحة من جواله، ويظهر لكل واحد رمز، ثم يكتب كل واحد رمز الآخر.
        </span>
      </p>
    </div>
  );
}

function Exchange({ h, busy, err, act }: { h: HandoverView; busy: boolean; err: Msg | null; act: (b: Record<string, string>) => Promise<boolean> }) {
  const [code, setCode] = useState("");
  const now = useNow();
  const left = now ? Math.max(0, Math.ceil((new Date(h.expires_at).getTime() - now.getTime()) / 1000)) : null;
  const expired = left === 0 && !h.they_confirmed;
  const them = h.role === "out" ? { en: "the nurse starting", ar: "الموظف المستلم" } : { en: "the nurse finishing", ar: "الموظف المسلّم" };

  async function type(v: string) {
    // Arabic keyboards type Arabic digits.
    const d = v.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/\D/g, "").slice(0, 6);
    setCode(d);
    if (d.length === 6 && !busy && !(await act({ action: "confirm", code: d }))) setCode("");
  }

  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-5 text-center">
        <p className="text-[14px] font-semibold text-ink-2">Your code · رمزك</p>
        <p className={cx("num mt-2 select-all text-[52px] font-bold leading-none tracking-[0.12em]", (expired || h.they_confirmed) && "opacity-30")} dir="ltr" data-testid="my-code">
          {h.code.slice(0, 3)}
          <span className="inline-block w-3" />
          {h.code.slice(3)}
        </p>
        {h.they_confirmed ? (
          <Tick en={`${h.peer_name} typed your code`} ar={`${h.peer_name} أدخل رمزك`} />
        ) : expired ? (
          <button className="btn btn-primary mt-4 w-full" onClick={() => act({ action: "refresh" })} disabled={busy}>
            <RefreshCw className="h-4 w-4" /> New code · رمز جديد
          </button>
        ) : (
          <p className="mt-3 text-[14px] text-ink-3">
            Tell it to {them.en} · أعطه {them.ar}
            {left !== null && (
              <span className="num mt-1 block text-[13px]" dir="ltr">
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
              </span>
            )}
          </p>
        )}
      </section>

      <section className="glass p-5 text-center">
        <label htmlFor="their-code" className="text-[14px] font-semibold text-ink-2">
          Their code · رمز {them.ar}
        </label>
        {h.i_confirmed ? (
          <Tick en={`You confirmed ${h.peer_name}`} ar={`أكّدت ${h.peer_name}`} />
        ) : (
          <input
            id="their-code"
            className="field num mt-3 h-[68px] text-center text-[34px] font-bold tracking-[0.25em]"
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            placeholder="••••••"
            value={code}
            readOnly={busy}
            onChange={(e) => type(e.target.value)}
          />
        )}
      </section>

      <ErrorText err={h.peer_cancelled ? { en: "The other nurse cancelled. Cancel here too and start again.", ar: "ألغى الزميل التسليم. ألغِ هنا أيضاً وابدأ من جديد." } : err} />

      {h.i_confirmed && !h.they_confirmed && !h.peer_cancelled && (
        <p className="flex items-center justify-center gap-2 py-1 text-[14px] text-ink-2" role="status">
          <LoaderCircle className="h-4 w-4 animate-spin" /> Waiting for {h.peer_name} to type your code
        </p>
      )}
      {h.they_confirmed && !h.i_confirmed && (
        <p className="py-1 text-center text-[14px] text-ink-2" role="status">
          Type their code to finish · اكتب رمزه لإكمال التسليم
        </p>
      )}
      <button className="btn btn-ghost" onClick={() => act({ action: "cancel" })} disabled={busy}>
        Cancel · إلغاء
      </button>
    </div>
  );
}

function Tick({ en, ar }: { en: string; ar: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex items-center justify-center gap-2.5 text-green" role="status">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-green/15">
        <Check className="h-5 w-5" strokeWidth={3} />
      </span>
      <span className="text-left text-[15px] font-semibold leading-snug">
        {en}
        <span className="block font-normal" dir="rtl">
          {ar}
        </span>
      </span>
    </motion.div>
  );
}

function Complete({ h, me, slug, onAgain }: { h: HandoverView; me: string; slug: string; onAgain: () => void }) {
  const z = zoned(h.completed_at!);
  const [from, to] = h.role === "out" ? [me, h.peer_name] : [h.peer_name, me];
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="glass p-6 text-center"
      role="status"
    >
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-green/15 text-green">
        <Check className="h-10 w-10" strokeWidth={3} />
      </span>
      <h2 className="mt-4 text-[26px] font-semibold tracking-tight">Endorsement complete</h2>
      <p className="text-[18px] text-ink-2">تم تسليم الشفت بنجاح</p>
      <dl className="mt-5 grid gap-2 text-left">
        {[
          ["Finished · سلّم", from],
          ["Started · استلم", to],
          ["Time · الوقت", `${z.date} · ${z.time}`],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-4 py-3">
            <dt className="shrink-0 text-[13px] text-ink-3">{k}</dt>
            <dd className="min-w-0 text-right text-[15px] font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <Link href={`/d/${slug}`} className="btn btn-primary mt-6 w-full">
        Back to checklists
      </Link>
      <button className="btn btn-ghost mt-2 w-full" onClick={onAgain}>
        New endorsement · تسليم جديد
      </button>
    </motion.section>
  );
}
