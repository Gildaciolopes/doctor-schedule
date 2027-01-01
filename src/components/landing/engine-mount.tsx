"use client";

import { useEffect, useRef } from "react";

import { startClosing } from "./engine/closing";
import { startHero } from "./engine/hero";
import { startJourney } from "./engine/journey";

/** Brings the server-rendered page to life. The page is complete without it. */
export function EngineMount() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const lp = ref.current!.closest<HTMLElement>(".lp")!;
    lp.dataset.js = "";
    const undo = [
      startHero(lp),
      startJourney(lp.querySelector<HTMLElement>(".journey")!),
      startClosing(lp),
    ];
    return () => undo.forEach((f) => f());
  }, []);
  return <span ref={ref} hidden />;
}
