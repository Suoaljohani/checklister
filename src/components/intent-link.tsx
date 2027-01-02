"use client";

import Link from "next/link";
import { useState } from "react";

/** A link to a page few people open from here: its page is fetched when a finger or mouse reaches it, not on every visit. */
export function IntentLink(props: React.ComponentProps<typeof Link>) {
  const [near, setNear] = useState(false);
  const reach = () => setNear(true);
  return <Link {...props} prefetch={near ? "auto" : false} onPointerEnter={reach} onPointerDown={reach} onFocus={reach} />;
}
