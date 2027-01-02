"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, LoaderCircle, LogIn, LogOut, RefreshCw } from "lucide-react";
import { Bi } from "@/components/bi";
import { useNow } from "@/components/clock";
import { EASE } from "@/components/motion";
import { BACK, PageMotion } from "@/components/page-motion";
import { hasStoredStaff, useStaff } from "@/components/staff";
import { StaffHeader } from "@/components/staff-header";
import { digits } from "@/lib/digits";
import type { HandoverView } from "@/lib/handover";
import type { HandoverRole } from "@/lib/types";
import { cx, zoned } from "@/lib/utils";
import { useHandover, type Action, type Message } from "./use-handover";

const CODE_LENGTH = 6;
const NEEDS_ACCOUNTS: Message = {
  ar: "تسليم الشفت يحتاج حسابات موظفين. اطلب من الإدارة إنشاء حسابك.",
  en: "Shift endorsement needs staff accounts. Ask the admin to create yours.",
};
const PEER_CANCELLED: Message = {
  ar: "ألغى زميلك التسليم. ألغِ هنا أيضًا وابدآ من جديد.",
  en: "The other nurse cancelled. Cancel here too and start again.",
};

export function HandoverScreen() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { staff, ready, mode } = useStaff();
  const { handover: h, error, unavailable, busy, act } = useHandover(ready && !!staff);
  // A finished endorsement stays on screen until the nurse asks for a new one.
  const [again, setAgain] = useState(false);

  useEffect(() => {
    if (ready && mode === "accounts" && !staff && !hasStoredStaff()) router.replace(`/d/${slug}?next=handover`);
  }, [ready, mode, staff, router, slug]);

  async function start(role: HandoverRole) {
    if (await act({ action: "start", role, department: slug })) setAgain(false);
  }

  let body: React.ReactNode;
  if (ready && mode === "open") body = <Notice m={NEEDS_ACCOUNTS} />;
  else if (unavailable) body = <Notice m={unavailable} />;
  else if (!staff || h === undefined) body = <div className="skeleton h-72" role="status" aria-label="جارٍ التحميل" />;
  else if (!h || again) body = <ChooseRole busy={busy} error={error} onPick={start} />;
  else if (h.completed_at) body = <Complete h={h} me={staff.name} slug={slug} onAgain={() => setAgain(true)} />;
  else body = <Exchange key={h.id} h={h} me={staff.name} busy={busy} error={error} act={act} />;

  return (
    <PageMotion>
      <div className="mx-auto w-full max-w-lg px-4">
        <StaffHeader back={`/d/${slug}`} title="تسليم الشفت" />
        <main className="pt-2">
          <h1 className="text-[28px] font-bold leading-tight">تسليم الشفت</h1>
          <p lang="en" className="en mb-5 text-[16px] text-ink-2">
            Shift endorsement
          </p>
          {body}
          <p dir="ltr" lang="en" className="tag glass mx-auto mt-7 flex w-fit px-4 py-1.5 text-[14px] font-medium text-ink-2 [--r:20px] [--tight:6px]">
            © <span className="num">2026</span> Shift endorsement by <span className="font-bold text-sky">Nalanazi125</span>
          </p>
        </main>
      </div>
    </PageMotion>
  );
}

function Notice({ m }: { m: Message }) {
  return (
    <div className="glass p-6">
      <p className="text-[17px] font-semibold leading-relaxed">{m.ar}</p>
      <p lang="en" className="en mt-1 text-[15px] text-ink-2">
        {m.en}
      </p>
    </div>
  );
}

function ErrorText({ error }: { error: Message | null }) {
  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.p
          role="alert"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.24, ease: EASE }}
          className="cell px-4 py-3 text-[15px] font-semibold leading-snug text-danger"
        >
          {error.ar}
          <span lang="en" className="en block text-[13.5px]">
            {error.en}
          </span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/* ---------- 1. Which side am I? ---------- */

const ROLES = [
  { role: "out", Icon: LogOut, ar: "أسلّم الشفت", en: "I'm finishing my shift" },
  { role: "in", Icon: LogIn, ar: "أستلم الشفت", en: "I'm starting my shift" },
] as const;

function ChooseRole({ busy, error, onPick }: { busy: boolean; error: Message | null; onPick: (r: HandoverRole) => void }) {
  return (
    <div className="grid gap-4">
      <ErrorText error={error} />
      <div className="grid grid-cols-2 gap-3">
        {ROLES.map(({ role, Icon, ar, en }, i) => (
          <button
            key={role}
            onClick={() => onPick(role)}
            disabled={busy}
            // Two petals that point at each other: one hands over, the other receives.
            className={cx(
              "glass glass-hover tap focus-ring flex min-h-[200px] flex-col justify-between p-5 text-start disabled:opacity-60",
              "[--r:64px] [--tight:64px]",
              i === 0 ? "rounded-ee-[12px]" : "rounded-es-[12px]",
            )}
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-blue text-white shadow-[0_12px_20px_-10px_rgba(11,95,158,.9)]">
              <Icon className="h-6 w-6 -scale-x-100" strokeWidth={1.9} />
            </span>
            <span>
              <span className="block text-[20px] font-bold leading-snug">{ar}</span>
              <span lang="en" className="en block text-[14px] leading-snug text-ink-2">
                {en}
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="glass px-5 py-4 text-[15px] leading-relaxed text-ink-2 [--r:26px]">
        يفتح كل واحد منكما هذه الصفحة من جواله. يظهر لكل واحد رمز، ثم يكتب كل واحد رمز الآخر.
        <span lang="en" className="en mt-1 block text-[13.5px] leading-snug">
          Each of you opens this page on your own phone, gets a code, and types the other&apos;s code.
        </span>
      </p>
    </div>
  );
}

/* ---------- 2. Swap codes ---------- */

/** The two people, side by side. Each petal fills once that person has confirmed. */
function People({ h, me }: { h: HandoverView; me: string }) {
  const mine = { name: me, done: h.i_confirmed };
  const theirs = { name: h.peer_name || "زميلك", done: h.they_confirmed };
  const [giver, taker] = h.role === "out" ? [mine, theirs] : [theirs, mine];
  const sides = [
    { ...giver, label: "يسلّم", en: "Finishing", corner: "rounded-ee-[10px]" },
    { ...taker, label: "يستلم", en: "Starting", corner: "rounded-es-[10px]" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3">
      {sides.map((s) => (
        <li
          key={s.label}
          className={cx(
            "glass relative flex min-h-[112px] flex-col justify-center overflow-hidden p-4 ps-5 [--r:46px] [--tight:46px]",
            s.corner,
          )}
        >
          <motion.span
            aria-hidden
            className="absolute inset-0 bg-blue"
            initial={false}
            animate={{ y: s.done ? "0%" : "101%" }}
            transition={{ duration: 0.7, ease: EASE }}
          />
          <span className={cx("relative transition-colors duration-300", s.done ? "text-white" : "text-ink")}>
            <span className="flex items-center gap-1.5 text-[14.5px]">
              {s.label}
              <span lang="en" className="en text-[13px]">
                {s.en}
              </span>
              {s.done && <Check className="h-4 w-4" strokeWidth={3} aria-label="أكّد" />}
            </span>
            <bdi className="mt-0.5 line-clamp-2 text-[17px] font-bold leading-snug">{s.name}</bdi>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Exchange({
  h,
  me,
  busy,
  error,
  act,
}: {
  h: HandoverView;
  me: string;
  busy: boolean;
  error: Message | null;
  act: (a: Action) => Promise<boolean>;
}) {
  const [code, setCode] = useState("");
  const now = useNow();
  const left = now ? Math.max(0, Math.ceil((new Date(h.expires_at).getTime() - now.getTime()) / 1000)) : null;
  const expired = left === 0 && !h.they_confirmed;

  async function type(value: string) {
    const d = digits(value).replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(d);
    // The sixth digit sends it.
    if (d.length === CODE_LENGTH && !busy && !(await act({ action: "confirm", code: d }))) setCode("");
  }

  return (
    <div className="grid gap-3">
      <People h={h} me={me} />

      <section className="petal-shape bg-blue p-5 text-center text-white shadow-[0_26px_44px_-26px_rgba(11,95,158,.95)] [--r:34px]">
        <h2 className="text-[16px] font-semibold">
          <Bi ar="أعطِ زميلك هذا الرمز" en="Your code" />
        </h2>
        <p
          dir="ltr"
          data-testid="my-code"
          className={cx("num mt-3 flex select-all justify-center gap-4 text-[clamp(44px,15vw,60px)] font-bold leading-none transition-opacity duration-300", (expired || h.they_confirmed) && "opacity-35")}
        >
          <span>{h.code.slice(0, 3)}</span>
          <span>{h.code.slice(3)}</span>
        </p>
        {h.they_confirmed ? (
          <p role="status" className="mt-4 flex items-center justify-center gap-2 text-[16px] font-bold">
            <Check className="h-5 w-5" strokeWidth={3} /> كتب <bdi>{h.peer_name}</bdi> رمزك
          </p>
        ) : expired ? (
          <button className="btn tap mt-4 w-full bg-white text-blue" onClick={() => act({ action: "refresh" })} disabled={busy}>
            <RefreshCw className="h-5 w-5" /> <Bi ar="رمز جديد" en="New code" />
          </button>
        ) : (
          <p className="mt-3 text-[15px]">
            {left !== null && (
              <>
                صالح لمدة{" "}
                <span className="num font-semibold" dir="ltr">
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
                </span>
              </>
            )}
          </p>
        )}
      </section>

      <section className="glass p-5">
        {h.i_confirmed ? (
          <p role="status" className="flex items-center justify-center gap-2 py-2 text-[16px] font-bold text-green">
            <Check className="h-5 w-5" strokeWidth={3} /> أكّدت رمز <bdi>{h.peer_name}</bdi>
          </p>
        ) : (
          <>
            <label htmlFor="their-code" className="label text-center">
              <Bi ar="اكتب رمز زميلك" en="Their code" />
            </label>
            <div className="relative" dir="ltr">
              <input
                id="their-code"
                className="field num h-[74px] text-center text-[34px] font-bold tracking-[0.34em] indent-[0.34em]"
                inputMode="numeric"
                autoComplete="off"
                placeholder="••••••"
                value={code}
                readOnly={busy}
                aria-invalid={!!error || undefined}
                onChange={(e) => type(e.target.value)}
              />
              {busy && <LoaderCircle className="absolute right-4 top-1/2 -mt-3 h-6 w-6 animate-spin text-blue" />}
            </div>
          </>
        )}
      </section>

      <ErrorText error={h.peer_cancelled ? PEER_CANCELLED : error} />
      {h.i_confirmed && !h.they_confirmed && !h.peer_cancelled && (
        <p role="status" className="flex items-center justify-center gap-2.5 py-1 text-[15px] text-ink-2">
          <LoaderCircle className="h-5 w-5 animate-spin text-blue" />
          <span>
            بانتظار أن يكتب <bdi className="font-semibold text-ink">{h.peer_name}</bdi> رمزك
          </span>
        </p>
      )}
      <button className="btn btn-ghost tap" onClick={() => act({ action: "cancel" })} disabled={busy}>
        <Bi ar="إلغاء التسليم" en="Cancel" />
      </button>
    </div>
  );
}

/* ---------- 3. Done ---------- */

function Complete({ h, me, slug, onAgain }: { h: HandoverView; me: string; slug: string; onAgain: () => void }) {
  const z = zoned(h.completed_at!);
  return (
    <div className="grid gap-3">
      <People h={{ ...h, i_confirmed: true, they_confirmed: true }} me={me} />
      <motion.section
        role="status"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.25 }}
        className="glass p-6 text-center"
      >
        <svg viewBox="0 0 64 64" className="mx-auto h-16 w-16" aria-hidden>
          <circle cx="32" cy="32" r="32" fill="var(--green)" />
          <motion.path
            d="M19 33.5l9 9 17.5-20"
            fill="none"
            stroke="#fff"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.42, ease: EASE, delay: 0.55 }}
          />
        </svg>
        <h2 className="mt-4 text-[27px] font-bold leading-tight">تم تسليم الشفت</h2>
        <p lang="en" className="en text-[16px] text-ink-2" style={{ textAlign: "center" }}>
          Endorsement complete
        </p>
        <p className="mt-3 text-[16px] text-ink-2">
          {z.dayAr} <span className="num">{z.date}</span>، الساعة <span className="num">{z.clock}</span>
        </p>
      </motion.section>
      <Link href={`/d/${slug}`} transitionTypes={BACK} className="btn btn-primary tap mt-1">
        <Bi ar="العودة للقوائم" en="Back to checklists" />
      </Link>
      <button className="btn btn-ghost tap" onClick={onAgain}>
        <Bi ar="تسليم جديد" en="New endorsement" />
      </button>
    </div>
  );
}
