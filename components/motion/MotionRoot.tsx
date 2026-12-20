"use client";

import { useRef, type ReactNode } from "react";

import {
  enterEase,
  gsap,
  motionQueries,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from "@/lib/motion/gsap";

const all = (root: HTMLElement, selector: string) =>
  gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector));

/**
 * Wraps a page's content and plays every `[data-animate]` entrance inside it.
 * The start states are set here in JavaScript, so with JS off the page is fully visible.
 * Render it inside the page (not the layout): its effect then runs only after the page
 * it wraps has hydrated, so GSAP never touches server HTML that React has not claimed yet.
 * The hero reveal is plain CSS (`.hero-rise` in globals.css) so it plays at first paint.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const scope = root.current;
      if (!scope || !contextSafe) return;

      const play = contextSafe(() => {
        const mm = gsap.matchMedia();
        mm.add(motionQueries, (ctx) => {
          const reduce = Boolean(ctx.conditions?.reduce);
          const lift = reduce ? 0 : 20;

          // Inner page titles: a lighter version of the hero reveal.
          all(scope, '[data-animate="page-title"]').forEach((title) => {
            if (reduce) {
              gsap.from(title, { opacity: 0, duration: 0.3 });
              return;
            }
            const split = SplitText.create(title, {
              type: "words",
              aria: "auto",
            });
            gsap.from(split.words, {
              y: 24,
              opacity: 0,
              duration: 0.5,
              stagger: 0.06,
              ease: enterEase,
            });
          });

          // Everything else enters once, as it scrolls into view, in small staggered batches.
          const isInList = (el: HTMLElement) =>
            Boolean(el.parentElement?.closest('[data-animate="list"]'));
          const targets = new Set<HTMLElement>([
            ...all(scope, '[data-animate="heading"]'),
            ...all(scope, '[data-animate="list"] > *'),
            ...all(scope, '[data-animate="card"]').filter(
              (el) => !isInList(el),
            ),
            ...all(scope, '[data-animate="gallery-item"]'),
          ]);
          // A section with nothing of the above still gets one soft entrance.
          all(scope, '[data-animate="section"]').forEach((section) => {
            if (!section.querySelector("[data-animate]")) targets.add(section);
          });
          const items = [...targets];
          if (items.length === 0) return;

          gsap.set(items, { opacity: 0, y: lift });
          ScrollTrigger.batch(items, {
            start: "top 90%",
            once: true,
            interval: 0.1,
            onEnter: (batch) =>
              gsap.to(batch, {
                opacity: 1,
                y: 0,
                duration: reduce ? 0.3 : 0.5,
                stagger: reduce ? 0 : 0.07,
                ease: enterEase,
                overwrite: true,
                clearProps: "transform,opacity",
              }),
          });

          // Fonts and images move triggers after first paint.
          void document.fonts.ready.then(() => ScrollTrigger.refresh());
        });
      });
      play();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="contents">
      {children}
    </div>
  );
}
