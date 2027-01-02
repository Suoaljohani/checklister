"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowRight } from "lucide-react";
import { progress, type Departments, DEPARTMENTS_URL } from "@/lib/departments";
import { useLive } from "@/lib/use-live";
import { Wordmark } from "./brand";
import { BACK, shared } from "./page-motion";
import { aim, DIVE_OUT } from "./star/dive";
import { Sculpture } from "./star/sculpture";

type Home = { transitionTypes: string[]; onClick?: () => void };

/** The star, folded down to a button that leads home. Shares its identity with the large one. */
function HomeStar(home: Home) {
  const { data } = useLive<Departments>(DEPARTMENTS_URL);
  return (
    <Link href="/" {...home} aria-label="الصفحة الرئيسية" className="tap focus-ring grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full">
      <ViewTransition name="star" share={shared("morph")} default="none">
        <Sculpture levels={data?.departments.map(progress) ?? []} width="52px" className="w-[52px]" />
      </ViewTransition>
    </Link>
  );
}

/** Top bar of the staff pages. It stays still while pages change underneath, and turns to glass on scroll. */
export function StaffHeader({
  back,
  department,
  title,
  star = true,
  children,
}: {
  back?: string;
  /** Slug of the department this page shows: going home leads back into its petal. */
  department?: string;
  /** Appears once the page's own heading has scrolled away. */
  title?: string;
  /** Show the small star here. Off where a large one is already on the page. */
  star?: boolean;
  children?: React.ReactNode;
}) {
  const home: Home = department ? { transitionTypes: DIVE_OUT, onClick: () => aim(department) } : { transitionTypes: BACK };
  return (
    <ViewTransition name="topbar" share={shared("still")} default="none">
      <header className="topbar">
        <div className="flex min-h-[52px] items-center justify-between gap-2">
          {back ? (
            <div className="flex items-center gap-1.5">
              <Link href={back} {...home} className="btn btn-ghost btn-sm btn-icon tap" aria-label="رجوع">
                <ArrowRight className="h-5 w-5" />
              </Link>
              {star && <HomeStar {...home} />}
            </div>
          ) : (
            <Wordmark />
          )}
          {title && <p className="topbar-title min-w-0 flex-1 truncate px-1 text-[16px] font-bold">{title}</p>}
          <div className="flex shrink-0 items-center gap-2">{children}</div>
        </div>
      </header>
    </ViewTransition>
  );
}
