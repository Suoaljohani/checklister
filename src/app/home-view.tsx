"use client";

import Link from "next/link";
import { ChevronLeft, UserRound, WifiOff } from "lucide-react";
import { useNow } from "@/components/clock";
import { Drop } from "@/components/drop";
import { Icon } from "@/components/icon";
import { Rise } from "@/components/motion";
import { IntentLink } from "@/components/intent-link";
import { NewsButton } from "@/components/news-button";
import { FORWARD, PageMotion } from "@/components/page-motion";
import { getLastDept, greeting, useStaff } from "@/components/staff";
import { StaffHeader } from "@/components/staff-header";
import { StarNav } from "@/components/star/star-nav";
import { lists } from "@/lib/arabic";
import { DEPARTMENTS_URL, nextCheck, shortName, type Dep, type Departments } from "@/lib/departments";
import { useLive } from "@/lib/use-live";

export function HomeView() {
  const { data, error, reload } = useLive<Departments>(DEPARTMENTS_URL, 60_000);
  const { staff } = useStaff();
  const now = useNow(60_000);
  const deps = data?.departments ?? null;
  const left = deps?.reduce((n, d) => n + d.pending, 0) ?? 0;
  const hello = now && greeting(now);

  return (
    <PageMotion>
      <div data-page className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <StaffHeader>
          <NewsButton />
          <IntentLink href="/admin" className="btn btn-ghost btn-sm btn-icon tap" aria-label="دخول الإدارة">
            <UserRound className="h-5 w-5" strokeWidth={1.8} />
          </IntentLink>
        </StaffHeader>

        <main className="grid grid-cols-[minmax(0,1fr)] lg:min-h-[calc(100svh-180px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center lg:gap-x-10">
          <section className="pt-1 lg:self-end lg:pb-7" style={{ visibility: hello ? "visible" : "hidden" }}>
            <h1 className="text-[clamp(28px,7.6vw,52px)] font-bold leading-[1.3]">
              {hello?.ar ?? "أهلاً"}
              {staff && `، ${staff.name.split(" ")[0]}`}
            </h1>
            <p className="mt-1 flex min-h-[28px] flex-wrap items-baseline gap-x-2.5 text-[17px] text-ink-2 lg:text-[20px]">
              {deps && (
                <>
                  <span>{left ? `${lists(left)} باقية الآن` : "كل قوائم هذا الوقت مكتملة"}</span>
                  <span lang="en" className="en text-[14px] lg:text-[16px]">
                    {left ? `${left} left now` : "All done for now"}
                  </span>
                </>
              )}
            </p>
          </section>

          {/* Sits between greeting and next card on phones; takes the whole left half on large screens. */}
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {deps?.length === 0 ? (
              <p className="glass my-10 p-6 text-center text-ink-2">لا توجد أقسام بعد. تضيفها الإدارة من لوحة التحكم.</p>
            ) : (
              <StarNav departments={deps} className="mx-auto w-full max-w-[460px] lg:max-w-[560px]" />
            )}
          </div>

          <div className="sticky bottom-(--safe-b) z-20 mt-4 lg:static lg:mt-0 lg:self-start">
            {error && !deps ? <Offline retry={reload} /> : deps && deps.length > 0 && <NextCard dep={nextCheck(deps, getLastDept())} />}
          </div>
        </main>
      </div>
    </PageMotion>
  );
}

/** The one check worth doing now, one tap away. Stays within reach of the thumb on phones. */
function NextCard({ dep }: { dep: Dep | null }) {
  const next = dep?.next;
  if (!next)
    return (
      <Rise className="glass glass-live flex items-center gap-4 px-5 py-4">
        <Drop value={1} size={34} />
        <p className="text-[17px] font-bold leading-snug">
          لا يوجد تشييك مطلوب الآن
          <span lang="en" className="en block text-[13.5px]">
            Nothing due right now
          </span>
        </p>
      </Rise>
    );
  return (
    <Rise i={2}>
      <Link
        href={`/d/${dep.slug}/${next.id}`}
        transitionTypes={FORWARD}
        className="glass glass-live tap flex items-center gap-3 p-3 [--r:32px] sm:p-4 lg:flex-wrap lg:gap-4 lg:p-6"
      >
        <span className="petal-shape grid h-12 w-12 shrink-0 place-items-center lens text-blue [--r:19px] [--tight:6px] lg:h-16 lg:w-16 lg:[--r:24px]">
          <Icon name={next.icon} className="h-6 w-6 lg:h-8 lg:w-8" />
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block truncate text-[13.5px] text-ink-2 lg:text-[16px]">
            التالي
            {next.until && (
              <>
                {" "}
                قبل <span className="num font-bold text-ink">{next.until}</span>
              </>
            )}
            ، {shortName(dep)}
          </span>
          <span className="block truncate text-[16px] font-bold lg:whitespace-normal lg:text-[22px]">{next.title_ar || next.title_en}</span>
          {next.title_ar && (
            <span lang="en" className="en block truncate text-[13px] text-ink-2 lg:text-[15px]">
              {next.title_en}
            </span>
          )}
        </span>
        <span className="btn btn-primary shrink-0 px-5 lg:w-full">
          ابدأ
          <span lang="en" className="en hidden text-[14px] lg:inline">
            Start check
          </span>
          <ChevronLeft className="h-5 w-5" />
        </span>
      </Link>
    </Rise>
  );
}

function Offline({ retry }: { retry: () => void }) {
  return (
    <div className="glass flex items-center gap-4 p-5" role="alert">
      <WifiOff className="h-7 w-7 shrink-0 text-danger" strokeWidth={1.8} />
      <p className="flex-1 font-semibold leading-snug">
        تعذّر تحميل الأقسام
        <span lang="en" className="en block text-[13.5px]">
          Check your connection
        </span>
      </p>
      <button onClick={retry} className="btn btn-ghost btn-sm tap">
        إعادة المحاولة
      </button>
    </div>
  );
}
