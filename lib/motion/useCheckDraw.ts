"use client";

import type { RefObject } from "react";

import { enterEase, gsap, motionQueries, useGSAP } from "./gsap";

/** Pops the confirmation badge in and draws the check mark inside it (about 0.6 s, once). */
export function useCheckDraw(ref: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const badge = ref.current;
      const path = badge?.querySelector("path");
      if (!badge || !path) return;

      const mm = gsap.matchMedia();
      mm.add(motionQueries, (ctx) => {
        if (ctx.conditions?.reduce) {
          gsap.from(badge, { opacity: 0, duration: 0.2 });
          return;
        }
        const length = path.getTotalLength();
        gsap
          .timeline({ defaults: { ease: enterEase } })
          .from(badge, { scale: 0.7, opacity: 0, duration: 0.3 })
          .fromTo(
            path,
            { strokeDasharray: length, strokeDashoffset: length },
            {
              strokeDashoffset: 0,
              duration: 0.35,
              clearProps: "strokeDasharray,strokeDashoffset",
            },
            "-=0.1",
          );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
}
