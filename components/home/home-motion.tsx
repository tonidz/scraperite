"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./home.module.css";

export function HomeHero({ children }: { children: ReactNode }) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = section.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!hero) return;
    let pending = 0;
    const render = () => {
      pending = 0;
      const { top, height } = hero.getBoundingClientRect();
      const progress = reduceMotion.matches ? 0 : Math.min(1, Math.max(0, -top / Math.max(height, 1)));
      hero.style.setProperty("--hero-offset", `${-progress * height * 0.4}px`);
      hero.style.setProperty("--hero-opacity", String(Math.max(0, 1 - progress ** 1.4 * 1.6)));
    };
    const update = () => {
      if (!pending) pending = window.requestAnimationFrame(render);
    };
    render();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    reduceMotion.addEventListener("change", update);
    return () => {
      window.cancelAnimationFrame(pending);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      reduceMotion.removeEventListener("change", update);
    };
  }, []);

  return <section ref={section} className={styles.hero}>{children}</section>;
}

export function HomeTips({ children }: { children: ReactNode }) {
  const band = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = band.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      section.dataset.visible = "true";
      observer.disconnect();
    }, { threshold: 0.2 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return <div ref={band} className={styles.tipBand}>{children}</div>;
}
