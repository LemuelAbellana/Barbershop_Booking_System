import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/** One ease for every entrance so the site moves with one rhythm. */
export const enterEase = "power3.out";

/** Passed to `gsap.matchMedia().add(...)`: `ctx.conditions.reduce` is true for reduced-motion users. */
export const motionQueries = {
  reduce: "(prefers-reduced-motion: reduce)",
  ok: "(prefers-reduced-motion: no-preference)",
};

export { gsap, ScrollTrigger, SplitText, useGSAP };
