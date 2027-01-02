"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeftRight,
  Building2,
  ChartColumn,
  ClipboardList,
  Clapperboard,
  FileDown,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  LogOut,
  Settings,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Bi } from "@/components/bi";
import { Wordmark } from "@/components/brand";
import { Modal } from "@/components/modal";
import { EASE } from "@/components/motion";
import { cx } from "@/lib/utils";

type Item = { href: string; ar: string; en: string; icon: LucideIcon };

/** The first four are on the phone's tab bar, the rest behind "more". */
const NAV: Item[] = [
  { href: "/admin", ar: "الرئيسية", en: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/records", ar: "السجلات", en: "Records", icon: ClipboardList },
  { href: "/admin/statistics", ar: "الإحصائيات", en: "Statistics", icon: ChartColumn },
  { href: "/admin/checklists", ar: "القوائم", en: "Checklists", icon: ListChecks },
  { href: "/admin/reports", ar: "التصدير", en: "Export", icon: FileDown },
  { href: "/admin/handovers", ar: "التسليم", en: "Endorse", icon: ArrowLeftRight },
  { href: "/admin/staff", ar: "الموظفون", en: "Staff", icon: Users },
  { href: "/admin/departments", ar: "الأقسام", en: "Rooms", icon: Building2 },
  { href: "/admin/news", ar: "الأخبار", en: "News", icon: Clapperboard },
  { href: "/admin/settings", ar: "الإعدادات", en: "Settings", icon: Settings },
];
const TABS = NAV.slice(0, 4);

const SLIDE = { duration: 0.34, ease: EASE };
const isHere = (path: string, { href }: Item) => (href === "/admin" ? path === href : path.startsWith(href));

/** Marks the open page. The same petal slides from one item to the next. */
function Marker({ id }: { id: string }) {
  return (
    <motion.span
      layoutId={id}
      transition={SLIDE}
      className="absolute inset-0 rounded-[20px] rounded-ss-[6px] bg-white shadow-[0_10px_18px_-12px_rgba(15,76,124,.75),inset_0_0_0_1px_rgba(11,111,184,.12)]"
    />
  );
}

export function TopNav({ onSignOut }: { onSignOut: () => void }) {
  const path = usePathname();
  return (
    <>
      <header className="sticky top-3 z-30 mt-3 hidden lg:block">
        <div className="glass glass-live flex items-center gap-3 p-2 ps-4 [--r:32px]">
          <Wordmark size={19} />
          <nav aria-label="صفحات الإدارة" className="flex min-w-0 flex-1 justify-center xl:gap-1">
            {NAV.map((item) => {
              const here = isHere(path, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={here ? "page" : undefined}
                  className={cx("tap focus-ring relative rounded-[20px] rounded-ss-[6px] px-2.5 py-1.5 text-center leading-tight xl:px-3", here ? "text-blue" : "text-ink hover:bg-white/45")}
                >
                  {here && <Marker id="top-marker" />}
                  <span className="relative block text-[14.5px] font-bold">{item.ar}</span>
                  <span lang="en" className="en relative block text-[12px]" style={{ textAlign: "center" }}>
                    {item.en}
                  </span>
                </Link>
              );
            })}
          </nav>
          <button onClick={onSignOut} className="btn btn-ghost btn-sm btn-icon tap" aria-label="تسجيل الخروج" title="تسجيل الخروج">
            <LogOut className="h-[19px] w-[19px]" strokeWidth={1.9} />
          </button>
        </div>
      </header>

      <header className="topbar lg:hidden">
        <div className="flex min-h-[52px] items-center justify-between">
          <Wordmark />
          <button onClick={onSignOut} className="btn btn-ghost btn-sm btn-icon tap" aria-label="تسجيل الخروج">
            <LogOut className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>
      </header>
    </>
  );
}

export function TabBar({ demo }: { demo: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const current = NAV.find((n) => isHere(path, n));
  const elsewhere = !!current && !TABS.includes(current);

  return (
    <>
      <nav aria-label="صفحات الإدارة" className="tabbar glass glass-live fixed! flex p-1.5 [--r:30px] lg:hidden">
        {TABS.map((item) => (
          <Link key={item.href} href={item.href} aria-current={item === current ? "page" : undefined} className={cx(TAB, item === current ? "text-blue" : "text-ink")}>
            {item === current && <Marker id="tab-marker" />}
            <item.icon className="relative h-[21px] w-[21px]" strokeWidth={1.9} />
            <span className="relative">{item.ar}</span>
          </Link>
        ))}
        {/* Shows where you are when the page is not one of the tabs. */}
        <button onClick={() => setOpen(true)} aria-haspopup="dialog" className={cx(TAB, elsewhere ? "text-blue" : "text-ink")}>
          {elsewhere && <Marker id="tab-marker" />}
          <LayoutGrid className="relative h-[21px] w-[21px]" strokeWidth={1.9} />
          <span className="relative">{elsewhere ? current.ar : "المزيد"}</span>
        </button>
      </nav>

      <Modal open={open} onClose={() => setOpen(false)} title={<Bi ar="كل الصفحات" en="All pages" />}>
        <div className="grid grid-cols-3 gap-2.5">
          {NAV.slice(TABS.length).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={item === current ? "page" : undefined}
              className={cx("cell tap focus-ring flex min-h-[104px] flex-col items-center justify-center gap-1.5 bg-white/80 text-center leading-tight", item === current && "text-blue shadow-[inset_0_0_0_2px_var(--blue)]")}
            >
              <item.icon className="h-6 w-6 text-blue" strokeWidth={1.8} />
              <Bi ar={item.ar} en={item.en} stack className="items-center text-[15px] font-bold [&>.en]:self-center" />
            </Link>
          ))}
        </div>
        {demo && <DemoNote className="mt-4" />}
      </Modal>
    </>
  );
}

const TAB = "tap focus-ring relative flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] rounded-ss-[6px] text-[12.5px] font-semibold leading-tight";

/** Without a database the records live in a file and are lost on the next deployment. */
export function DemoNote({ className }: { className?: string }) {
  return (
    <p className={cx("cell flex items-center gap-2.5 bg-[#fff4dd] px-4 py-3 text-[14px] font-semibold leading-snug text-warn", className)}>
      <TriangleAlert className="h-5 w-5 shrink-0" strokeWidth={1.9} />
      <Bi ar="تخزين تجريبي: البيانات مؤقتة" en="Demo storage, data is temporary" className="justify-start!" />
    </p>
  );
}
