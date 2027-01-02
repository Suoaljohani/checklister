import Image from "next/image";
import Link from "next/link";
import { BACK } from "./page-motion";

/** The star and the "checklistER" wordmark. */
export function Wordmark({ href = "/", size = 21 }: { href?: string; size?: number }) {
  return (
    <Link href={href} transitionTypes={BACK} className="focus-ring tap flex min-h-11 items-center gap-2.5 rounded-2xl" aria-label="checklistER، الصفحة الرئيسية">
      <Image src="/brand/mark.svg" alt="" width={89} height={86} className="h-9 w-auto" priority unoptimized />
      <span dir="ltr" lang="en" className="font-bold leading-none tracking-tight" style={{ fontSize: size }}>
        checklist<span className="text-er">ER</span>
      </span>
    </Link>
  );
}

export function HospitalBadge() {
  return (
    <span className="flex items-center gap-2.5">
      <Image src="/brand/mark.svg" alt="" width={89} height={86} className="h-8 w-auto" unoptimized />
      <span className="leading-snug">
        <span className="block text-[14px] font-semibold">مستشفى الحديثة العام</span>
        <span lang="en" className="en block text-[12px]">
          Alhadithah General Hospital
        </span>
      </span>
    </span>
  );
}
