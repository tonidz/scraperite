"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ResellerHero({ children }: { children: ReactNode }) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = section.current;
    if (!hero) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const render = () => {
      frame = 0;
      const { top, height } = hero.getBoundingClientRect();
      const progress = reduceMotion.matches ? 0 : Math.min(1, Math.max(0, -top / Math.max(height, 1)));
      hero.style.setProperty("--reseller-backdrop-fade", String(1 - progress * 0.9));
      hero.style.setProperty("--reseller-text-offset", `${progress * height * 0.45}px`);
      hero.style.setProperty("--reseller-text-fade", String(Math.max(0, 1 - progress * 1.4)));
    };

    function update() {
      if (!frame) frame = window.requestAnimationFrame(render);
    }

    render();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    reduceMotion.addEventListener("change", update);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      reduceMotion.removeEventListener("change", update);
    };
  }, []);

  return (
    <header ref={section} className="relative overflow-hidden text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[#F26B1D]"
        style={{ opacity: "var(--reseller-backdrop-fade, 1)" }} />
      <div className="relative mx-auto flex max-w-[1160px] flex-wrap items-end justify-between gap-8 px-5 py-14 sm:px-8 sm:py-24"
        style={{ transform: "translateY(var(--reseller-text-offset, 0px))", opacity: "var(--reseller-text-fade, 1)" }}>
        {children}
      </div>
    </header>
  );
}
