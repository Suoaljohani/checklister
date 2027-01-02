"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

/** Some pages open with the large star. There the one behind makes room for it. */
function place(path: string) {
  if (path === "/") return "away";
  if (path === "/admin") return "later";
  if (/^\/d\/[^/]+$/.test(path)) return "aside";
}

/** The hospital star the glass stands in front of. */
function Star() {
  return <div className="backdrop-star" data-star={place(usePathname())} />;
}

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      <Suspense>
        <Star />
      </Suspense>
    </div>
  );
}
