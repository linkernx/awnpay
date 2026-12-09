"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Labels = { region: string; prev: string; next: string; pause: string; play: string; slide: string[]; goTo: string[] };

const INTERVAL_MS = 6500;

/**
 * Homepage hero slider. Auto-advances, pauses on hover / keyboard focus, has a pause button,
 * respects reduced motion, supports swipe, and keeps off-screen slides away from keyboard and screen readers.
 */
export function HeroCarousel({ slides, labels }: { slides: ReactNode[]; labels: Labels }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [hold, setHold] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || stopped || hold || reducedMotion) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, count, stopped, hold, reducedMotion]);

  const arrow =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg bg-white/95 text-brand-700 shadow-lg ring-1 ring-black/10 transition hover:bg-white sm:flex";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.region}
      data-hero-carousel
      className="relative overflow-hidden rounded-[20px] shadow-lift ring-1 ring-brand-100 sm:rounded-[28px]"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHold(false);
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        const end = event.changedTouches[0]?.clientX;
        if (start === null || end === undefined || Math.abs(end - start) < 40) return;
        go(index + (end < start ? 1 : -1));
      }}
    >
      <div className="flex transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={labels.slide[i]}
            aria-hidden={i !== index}
            inert={i !== index}
            data-slide={i}
            className="flex w-full shrink-0 flex-col [&>*]:flex-1"
          >
            {slide}
          </div>
        ))}
      </div>

      {count > 1 ? (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label={labels.prev} className={`${arrow} left-3`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label={labels.next} className={`${arrow} right-3`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
          <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={labels.goTo[i]}
                aria-current={i === index ? "true" : undefined}
                className={`h-2.5 rounded-full ring-1 ring-black/10 transition-all ${i === index ? "w-7 bg-brand-600" : "w-2.5 bg-white/80 hover:bg-white"}`}
              />
            ))}
            <button
              type="button"
              onClick={() => setStopped((value) => !value)}
              aria-label={stopped ? labels.play : labels.pause}
              aria-pressed={stopped}
              className="ml-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/25 text-white transition hover:bg-black/40"
            >
              {stopped ? (
                <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden>
                  <path d="M7 4.5v15l12.5-7.5Z" fill="currentColor" />
                </svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden>
                  <path d="M8 5v14M16 5v14" />
                </svg>
              )}
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
