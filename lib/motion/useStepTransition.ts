"use client";

import { useRef, type RefObject } from "react";

import { enterEase, gsap, motionQueries, useGSAP } from "./gsap";

/**
 * Slides/fades the booking step container in when the step number changes (0.25 s).
 * The first render is skipped so the page never starts hidden; taps are never blocked.
 */
export function useStepTransition(
  ref: RefObject<HTMLElement | null>,
  step: number,
) {
  const previous = useRef(step);

  useGSAP(
    () => {
      const element = ref.current;
      const from = previous.current;
      previous.current = step;
      if (!element || from === step) return;

      const mm = gsap.matchMedia();
      mm.add(motionQueries, (ctx) => {
        const reduce = Boolean(ctx.conditions?.reduce);
        gsap.fromTo(
          element,
          { opacity: 0, x: reduce ? 0 : step > from ? 24 : -24 },
          {
            opacity: 1,
            x: 0,
            duration: reduce ? 0.2 : 0.25,
            ease: enterEase,
            clearProps: "transform,opacity",
          },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [step], scope: ref },
  );
}
