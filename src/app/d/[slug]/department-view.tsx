"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, ViewTransition } from "react";
import { HandoverLink } from "@/components/handover-link";
import { NewsButton } from "@/components/news-button";
import { FORWARD, PageMotion, shared } from "@/components/page-motion";
import { clearSavedSignature, setLastDept, useStaff, type Staff } from "@/components/staff";
import { StaffHeader } from "@/components/staff-header";
import { PetalRail } from "@/components/star/petal-rail";
import { Sculpture } from "@/components/star/sculpture";
import { StarNav } from "@/components/star/star-nav";
import { PETALS } from "@/components/star/layers";
import { diveShare } from "@/components/star/dive";
import { DEPARTMENTS_URL, departmentUrl, fullName, progress, type Departments } from "@/lib/departments";
import { useLive } from "@/lib/use-live";
import { useWide } from "@/lib/use-wide";
import { AccountButton } from "./account-sheet";
import { CheckList, type DepartmentData } from "./check-list";
import { SignIn } from "./sign-in";

export function DepartmentView() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  // Set when someone scanned a checklist's QR code but still has to sign in.
  const next = useSearchParams().get("next");
  const { data, error } = useLive<DepartmentData>(departmentUrl(slug), 60_000);
  const { data: all } = useLive<Departments>(DEPARTMENTS_URL, 60_000);
  const { staff, setStaff, ready, mode, signIn, signOut } = useStaff();
  const [editing, setEditing] = useState(false);
  const wide = useWide();

  useEffect(() => setLastDept(slug), [slug]);

  const departments = all?.departments ?? null;
  const department = data?.department ?? departments?.find((d) => d.slug === slug);
  const signedIn = !!staff && !editing;

  function carryOn() {
    if (next && /^[\w-]+$/.test(next)) router.push(`/d/${slug}/${next}`, { transitionTypes: FORWARD });
  }
  async function onAccount(no: string, password: string) {
    await signIn(no, password);
    clearSavedSignature();
    carryOn();
  }
  function onName(s: Staff) {
    if (staff && staff.name.trim().toLowerCase() !== s.name.toLowerCase()) clearSavedSignature();
    setStaff(s);
    setEditing(false);
    carryOn();
  }
  async function onLeave() {
    if (mode === "open") return setEditing(true);
    clearSavedSignature();
    await signOut();
  }

  if (error === "missing") return <Missing />;

  return (
    <PageMotion>
      <div data-page className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <StaffHeader back="/" department={slug} star={!wide && signedIn} title={signedIn && department ? fullName(department) : undefined}>
          <NewsButton />
          {signedIn && <AccountButton staff={staff} mode={mode} onLeave={onLeave} />}
        </StaffHeader>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
          {wide && (
            <StarNav departments={departments} current={slug} width="560px" className="sticky top-24 col-start-2 row-start-1 mx-auto w-full max-w-[540px] self-start" />
          )}
          <ViewTransition name="lists" share={{ "petal-beside": "dive", default: "none" }} default="none" onShare={diveShare}>
            <main data-lists className="col-start-1 row-start-1 pb-4 pt-2">
              {!ready || !data ? (
                <div className="skeleton h-[420px] [--r:30px]" role="status" aria-label="جارٍ التحميل" />
              ) : signedIn ? (
                <div className="flex items-start gap-2.5">
                  {!wide && departments && departments.length > 1 && <PetalRail departments={departments} current={slug} />}
                  <div className="min-w-0 flex-1">
                    <CheckList data={data} />
                    {mode === "accounts" && <HandoverLink key={staff.no} slug={slug} className="mt-3" />}
                  </div>
                </div>
              ) : (
                <Welcome star={!wide} levels={departments?.slice(0, PETALS.length).map(progress) ?? []} active={departments?.findIndex((d) => d.slug === slug)}>
                  <h1 className="text-[clamp(23px,6.6vw,34px)] font-bold leading-[1.35]">{fullName(data.department)}</h1>
                  {data.department.name_ar.trim() && (
                    <p lang="en" className="en text-[15px] text-ink-2">
                      {data.department.name_en}
                    </p>
                  )}
                  <p className="mb-5 mt-2 text-[15.5px] text-ink-2">
                    {mode === "accounts" ? "أدخل رقمك وكلمة مرورك لفتح القوائم." : "اكتب اسمك لتبدأ التشييك."}
                  </p>
                  <SignIn mode={mode} staff={staff} onAccount={onAccount} onName={onName} />
                </Welcome>
              )}
            </main>
          </ViewTransition>
        </div>
      </div>
    </PageMotion>
  );
}

/** Signing in: the star stands over a sheet of glass that rises to meet it. */
function Welcome({ star, levels, active, children }: { star: boolean; levels: number[]; active?: number; children: React.ReactNode }) {
  const petal = active !== undefined && active >= 0 && active < PETALS.length ? active : undefined;
  return (
    <div className="mx-auto max-w-md lg:max-w-none">
      {star && (
        <ViewTransition name="star" share={shared("morph")} default="none">
          <Sculpture levels={levels} active={petal} width="300px" className="mx-auto -mb-16 w-[min(74vw,300px)]" />
        </ViewTransition>
      )}
      <ViewTransition enter="sheet" exit="sheet" default="none">
        <section className="glass glass-live p-5 [--r:38px] sm:p-7">{children}</section>
      </ViewTransition>
    </div>
  );
}

function Missing() {
  return (
    <div className="mx-auto w-full max-w-md px-4">
      <StaffHeader back="/" />
      <main className="glass mt-10 p-7">
        <h1 className="text-[22px] font-bold">هذا القسم غير موجود</h1>
        <p lang="en" className="en text-ink-2">
          Department not found
        </p>
        <p className="mt-3 text-ink-2">قد يكون الرابط قديمًا أو أوقفت الإدارة القسم.</p>
        <Link href="/" className="btn btn-primary tap mt-5 w-full">
          كل الأقسام
        </Link>
      </main>
    </div>
  );
}
