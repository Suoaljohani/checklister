"use client";

/* eslint-disable @next/next/no-img-element -- posts come from storage in any size */
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, ChevronsUp, Pause, Pin, Play, Share2, Volume2, VolumeX } from "lucide-react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";
import { BACK, PageMotion } from "@/components/page-motion";
import { Sculpture } from "@/components/star/sculpture";
import { useLive } from "@/lib/use-live";
import { cx } from "@/lib/utils";

type Post = {
  id: string;
  kind: "image" | "video" | "text";
  caption: string;
  media_url: string;
  poster_url: string;
  width: number;
  height: number;
  bg: string;
  pinned: boolean;
  created_at: string;
};

const SEEN = "chk_news_seen";
const HINT = "chk_news_hint";
const FULL_STAR = [1, 1, 1, 1, 1];
const NONE: Post[] = [];

const UNITS = [
  { below: 60, size: 1, unit: "second" },
  { below: 3600, size: 60, unit: "minute" },
  { below: 86_400, size: 3600, unit: "hour" },
  { below: 86_400 * 30, size: 86_400, unit: "day" },
] as const;

function timeAgo(iso: string) {
  const s = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const u = UNITS.find((x) => Math.abs(s) < x.below);
  if (u) return new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" }).format(Math.round(s / u.size), u.unit);
  return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" }).format(new Date(iso));
}

/** Vertical, full-screen news: swipe up for the next post. */
export function NewsFeed() {
  const { data, error } = useLive<{ posts: Post[] }>("/api/news");
  const posts = data?.posts ?? (error ? NONE : null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [hint, setHint] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const focus = useSearchParams().get("p");

  // Remember what was seen, so the news button can show a dot. Explain swiping once.
  useEffect(() => {
    if (!posts?.length) return;
    try {
      const latest = posts.reduce((m, p) => (p.created_at > m ? p.created_at : m), "");
      localStorage.setItem(SEEN, latest);
      if (posts.length > 1 && !localStorage.getItem(HINT)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hint read from storage
        setHint(true);
        localStorage.setItem(HINT, "1");
      }
    } catch {
      // Private browsing: the dot simply comes back.
    }
  }, [posts]);

  // Open a shared post directly (/news?p=<id>).
  useEffect(() => {
    if (!posts || !focus) return;
    const i = posts.findIndex((p) => p.id === focus);
    if (i > 0) scroller.current?.children[i]?.scrollIntoView({ block: "start" });
  }, [posts, focus]);

  // Which post is on screen.
  useEffect(() => {
    const root = scroller.current;
    if (!root || !posts?.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { root, threshold: 0.6 },
    );
    Array.from(root.children).forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [posts]);

  const go = useCallback((dir: 1 | -1) => {
    const root = scroller.current;
    root?.scrollBy({ top: dir * root.clientHeight, behavior: "smooth" });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      go(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <PageMotion>
      <main className="fixed inset-0 z-40">
        {/* Full screen on phones, a phone-shaped stage on larger screens. */}
        <div className="relative mx-auto h-full w-full max-w-[520px] overflow-hidden bg-[#0b3357] text-white [--lens:linear-gradient(150deg,#f4fcff,#cbe7fb)] sm:h-[calc(100%-48px)] sm:translate-y-6 sm:rounded-[44px] sm:rounded-ss-[14px] sm:shadow-[0_40px_80px_-40px_rgba(15,76,124,.9)]">
          <h1 className="sr-only">الأخبار</h1>
          <div ref={scroller} tabIndex={0} aria-label="منشورات الأخبار" className="no-scrollbar h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain outline-none">
            {posts?.map((p, i) => <Slide key={p.id} post={p} index={i} active={i === active} near={Math.abs(i - active) <= 1} muted={muted} />)}
            {posts?.length === 0 && <Empty />}
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[max(14px,env(safe-area-inset-top))]">
            <Link href="/" transitionTypes={BACK} className="btn btn-ghost btn-sm btn-icon tap pointer-events-auto text-ink" aria-label="رجوع">
              <ArrowRight className="h-5 w-5" />
            </Link>
            {posts?.[active]?.kind === "video" && (
              <button
                className="btn btn-ghost btn-sm btn-icon tap pointer-events-auto text-ink"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
              >
                {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
            )}
          </div>

          {posts && posts.length > 1 && (
            <ol aria-hidden className="pointer-events-none absolute end-2 top-1/2 flex -translate-y-1/2 flex-col gap-2">
              {posts.slice(0, 12).map((p, i) => (
                <li
                  key={p.id}
                  className={cx(
                    "h-2.5 w-2.5 rotate-45 rounded-full rounded-tl-[2px] bg-white shadow-[0_0_0_1px_rgba(8,41,74,.25)] transition-[opacity,scale] duration-200",
                    i === active ? "opacity-100" : "scale-[.6] opacity-60",
                  )}
                />
              ))}
            </ol>
          )}

          <AnimatePresence>
            {hint && active === 0 && (
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: [0, -8, 0] }}
                exit={{ opacity: 0 }}
                transition={{ y: { repeat: 3, duration: 1.2 }, opacity: { duration: 0.3 } }}
                onClick={() => {
                  setHint(false);
                  go(1);
                }}
                className="btn btn-ghost absolute inset-x-0 top-[calc(max(14px,env(safe-area-inset-top))+2px)] mx-auto w-fit text-ink"
              >
                <ChevronsUp className="h-5 w-5" /> اسحب للأعلى
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </main>
    </PageMotion>
  );
}

function Slide({ post: p, index, active, near, muted }: { post: Post; index: number; active: boolean; near: boolean; muted: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [flash, setFlash] = useState<"play" | "pause" | null>(null);

  // Play the video on screen, pause the others.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active && !paused) v.play().catch(() => {});
    else v.pause();
  }, [active, paused, near]);
  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted, near]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a post scrolled back into view starts playing again
    if (!active) setPaused(false);
  }, [active]);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 600);
    return () => clearTimeout(t);
  }, [flash]);

  function toggle() {
    setPaused((x) => !x);
    setFlash(paused ? "play" : "pause");
  }

  const blurred = p.kind === "video" ? p.poster_url : p.media_url;

  return (
    <section data-i={index} className="relative h-full w-full snap-start snap-always overflow-hidden" aria-label={`خبر ${index + 1}`}>
      {p.kind === "text" ? (
        <TextPost text={p.caption} bg={p.bg} near={near} />
      ) : (
        <>
          {blurred && near && <img src={blurred} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-2xl" />}
          {p.kind === "image" && near && <img src={p.media_url} alt={p.caption.slice(0, 80)} className="absolute inset-0 h-full w-full object-contain" />}
          {p.kind === "video" && near && (
            <video
              ref={video}
              src={p.media_url}
              poster={p.poster_url || undefined}
              className={cx("absolute inset-0 h-full w-full", p.height > p.width ? "object-cover" : "object-contain")}
              playsInline
              loop
              muted
              preload={active ? "auto" : "metadata"}
              onTimeUpdate={({ currentTarget: v }) => {
                if (progress.current) progress.current.style.transform = `scaleX(${v.currentTime / (v.duration || 1)})`;
              }}
            />
          )}
          {p.kind === "video" && <button onClick={toggle} aria-label={paused ? "تشغيل الفيديو" : "إيقاف الفيديو"} className="absolute inset-0" />}
        </>
      )}

      <AnimatePresence>
        {flash && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="pointer-events-none absolute inset-0 m-auto grid h-20 w-20 place-items-center rounded-full bg-ink/60"
          >
            {flash === "pause" ? <Pause className="h-9 w-9" /> : <Play className="h-9 w-9" />}
          </motion.span>
        )}
      </AnimatePresence>

      <Caption post={p} />
      {p.kind === "video" && <div ref={progress} className="absolute inset-x-0 bottom-0 h-1 origin-right scale-x-0 bg-white" />}
    </section>
  );
}

/** Words on their own colour, with the star behind them. */
function TextPost({ text, bg, near }: { text: string; bg: string; near: boolean }) {
  return (
    <div
      className="absolute inset-0"
      style={{ background: `radial-gradient(120% 70% at 50% 0%, color-mix(in oklab, ${bg || "#0b6fb8"} 70%, #0b3357), #08294a 92%)` }}
    >
      {near && <Sculpture levels={FULL_STAR} bloom={false} width="560px" className="absolute -end-[24%] -top-[7%] w-[112%] opacity-35" />}
      <div className="absolute inset-x-0 bottom-36 top-20 grid place-items-center px-8">
        <p dir="auto" className="whitespace-pre-line text-[clamp(24px,7vw,32px)] font-bold leading-[1.6] [text-wrap:balance]">
          {text}
        </p>
      </div>
    </div>
  );
}

/** Who posted it, when, and the words under a picture, on a card of glass. */
function Caption({ post: p }: { post: Post }) {
  const [more, setMore] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = p.kind === "text" ? "" : p.caption;
  const long = text.length > 110 || text.split("\n").length > 2;

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  async function share() {
    const url = `${location.origin}/news?p=${encodeURIComponent(p.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: "أخبار قسم الطوارئ", text: p.caption.slice(0, 120), url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // The person closed the share sheet.
    }
  }

  return (
    <div className="glass-strong absolute inset-x-3 bottom-[max(14px,env(safe-area-inset-bottom))] p-4 text-ink [--r:30px]">
      <div className="flex items-center gap-3">
        <Image src="/brand/mark.svg" alt="" width={89} height={86} className="h-9 w-auto shrink-0" unoptimized />
        <div className="min-w-0 flex-1 leading-snug">
          <p className="truncate text-[16px] font-bold">قسم الطوارئ</p>
          <p className="flex items-center gap-2 text-[14px] text-ink-2">
            {timeAgo(p.created_at)}
            {p.pinned && (
              <span className="inline-flex items-center gap-1 font-semibold text-sky">
                <Pin className="h-3.5 w-3.5" /> مثبّت
              </span>
            )}
          </p>
        </div>
        <button onClick={share} className="btn btn-ghost btn-sm btn-icon tap" aria-label={copied ? "تم نسخ الرابط" : "مشاركة"}>
          {copied ? <Check className="h-5 w-5 text-green" /> : <Share2 className="h-5 w-5" />}
        </button>
      </div>
      {text && (
        <>
          <p dir="auto" className={cx("scroll-thin mt-3 whitespace-pre-line text-[16px] leading-relaxed", more ? "max-h-[42dvh] overflow-y-auto" : "line-clamp-2")}>
            {text}
          </p>
          {long && (
            <button onClick={() => setMore((m) => !m)} aria-expanded={more} className="tap focus-ring -mb-2 min-h-11 rounded-xl text-[15px] font-bold text-sky">
              {more ? "إخفاء" : "المزيد"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Empty() {
  return (
    <div className="grid h-full place-items-center px-8 text-center">
      <div>
        <Sculpture levels={[]} width="240px" className="mx-auto w-[240px]" />
        <p className="mt-4 text-[22px] font-bold">لا توجد أخبار بعد</p>
        <p className="mt-1 text-[16px]">ستظهر هنا صور القسم وأخباره.</p>
        <Link href="/" transitionTypes={BACK} className="btn btn-ghost tap mt-6 text-ink">
          <Bi ar="الرئيسية" en="Home" />
        </Link>
      </div>
    </div>
  );
}
