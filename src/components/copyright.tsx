"use client";

import { useEffect, useState } from "react";

export function Copyright() {
  const [year, setYear] = useState(2026);
  const [owner, setOwner] = useState("MAlanazi354");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once after mount (browser-only value / data fetch)
    setYear(new Date().getFullYear());
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => s?.copyright_owner && setOwner(s.copyright_owner))
      .catch(() => {});
  }, []);

  return (
    <footer className="site-footer px-4 pb-(--safe-b) pt-12 text-center text-[13px] leading-7 text-ink-2 print:hidden">
      <div className="glass mx-auto w-fit px-5 py-2 [--r:22px] [--tight:7px]">
        <p>
          جميع الحقوق محفوظة، مستشفى الحديثة العام <span className="num">{year}</span> ©
        </p>
        <p lang="en" dir="ltr">
          Designed &amp; developed by <span className="font-semibold text-sky">{owner}</span>
        </p>
      </div>
    </footer>
  );
}
