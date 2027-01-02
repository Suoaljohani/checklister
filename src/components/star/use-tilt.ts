"use client";

import { useReducedMotion, useSpring } from "motion/react";

const SPRING = { stiffness: 170, damping: 20, mass: 0.7 };
/** Degrees at the rim: a mouse passing over leans the star a little, a press leans it clearly. */
const HOVER = 7;
const PRESS = 13;

/** Leans the star towards the pointer, like a dish resting on its centre. Springs back when released. */
export function useTilt() {
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, SPRING);
  const rotateY = useSpring(0, SPRING);

  const lean = (e: React.PointerEvent<HTMLElement>, force: number) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    rotateX.set(-((e.clientY - r.top) / r.height - 0.5) * 2 * force);
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 2 * force);
  };
  const rest = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return {
    tilt: { rotateX, rotateY },
    handlers: {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => lean(e, PRESS),
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => e.pointerType === "mouse" && lean(e, e.buttons ? PRESS : HOVER),
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => (e.pointerType === "mouse" ? lean(e, HOVER) : rest()),
      onPointerLeave: rest,
      onPointerCancel: rest,
    },
  };
}
