"use client";

import { ViewTransition } from "react";
import { diveEnter, diveExit } from "./star/dive";

/**
 * Wraps a whole page, header included: React only animates what stands above the page's first element.
 * Going deeper slides in from the left, returning slides back out, and a petal opens onto its page (star/dive.ts).
 */
export function PageMotion({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ "petal-in": "dive", "petal-out": "dive", "petal-beside": "none", "nav-forward": "nav-forward", "nav-back": "nav-back", default: "fade" }}
      exit={{ "petal-in": "dive", "petal-out": "dive", "petal-beside": "none", "nav-forward": "nav-forward", "nav-back": "nav-back", default: "fade" }}
      default="none"
      onEnter={diveEnter}
      onExit={diveExit}
    >
      {children}
    </ViewTransition>
  );
}

export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];

/** Parts that two pages have in common keep their place, except when the camera moves through a petal: then they belong to their page. */
export const shared = (share: "morph" | "still") => ({ "petal-in": "none", "petal-out": "none", default: share });
