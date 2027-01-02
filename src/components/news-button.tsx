"use client";

import { Clapperboard } from "lucide-react";
import { useLive } from "@/lib/use-live";
import { useStored } from "@/lib/use-stored";
import { IntentLink } from "./intent-link";
import { FORWARD } from "./page-motion";

const SEEN = "chk_news_seen";

/** Way to the news, with a dot while there are posts this phone has not shown yet. Hidden while there is no news. */
export function NewsButton() {
  const { data } = useLive<{ latest: string; count: number }>("/api/news?meta=1");
  const seen = useStored(SEEN);
  if (!data?.count) return null;
  const fresh = data.latest > (seen ?? "");
  return (
    <IntentLink href="/news" transitionTypes={FORWARD} className="btn btn-ghost btn-sm btn-icon tap" aria-label={fresh ? "الأخبار، يوجد جديد" : "الأخبار"}>
      <Clapperboard className="h-5 w-5" strokeWidth={1.8} />
      {fresh && <span className="absolute end-0.5 top-0.5 h-3 w-3 rounded-full bg-er ring-2 ring-white" aria-hidden />}
    </IntentLink>
  );
}
