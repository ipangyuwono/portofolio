"use client";

import { useEffect } from "react";

const SMOOTH_WINDOW_MS = 1500;

/**
 * Smooth scrolling for in-page links, without a global `scroll-behavior: smooth`.
 *
 * Why not CSS: GSAP ScrollTrigger resets and restores the scroll offset while it refreshes
 * (load, fonts, resize). With `scroll-behavior: smooth` that restore is *animated* and gets
 * cut off, so opening `/en/#contact` strands the visitor near the top. Instead we enable
 * smooth behaviour only for a moment after the visitor clicks an anchor, and let the browser
 * perform the native hash navigation (which keeps focus, history and :target working).
 */
export function AnchorScroll() {
  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || link.getAttribute("href") === "#") return;
      const hash = link.getAttribute("href")?.slice(1);
      if (!hash) return;

      const targetEl = document.getElementById(hash);
      const slide = targetEl?.closest<HTMLElement>(".horizontal-slide");
      const panorama = document.querySelector<HTMLElement>("[data-horizontal-panorama]");
      const track = document.querySelector<HTMLElement>("[data-horizontal-track]");

      if (targetEl && slide && panorama && track) {
        e.preventDefault();
        const pinContainer = panorama.closest<HTMLElement>(".pin-spacer") || panorama;
        const scrollY = window.scrollY;
        const panoramaTop = pinContainer.getBoundingClientRect().top + scrollY;
        const scrollDist = Math.max(0, track.scrollWidth - window.innerWidth);
        const slides = Array.from(track.querySelectorAll(".horizontal-slide"));
        const slideIndex = slides.indexOf(slide);
        const totalSlides = slides.length;
        const fraction = totalSlides > 1 ? slideIndex / (totalSlides - 1) : 0;
        const targetScroll = panoramaTop + fraction * scrollDist;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          window.scrollTo({ top: targetScroll, behavior: "instant" });
        } else {
          window.scrollTo({ top: targetScroll, behavior: "smooth" });
        }
        window.history.pushState(null, "", `#${hash}`);
        const heading = targetEl.querySelector<HTMLElement>("h1, h2, h3") || targetEl;
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      root.style.scrollBehavior = "smooth";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => root.style.removeProperty("scroll-behavior"), SMOOTH_WINDOW_MS);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      window.clearTimeout(timer);
      root.style.removeProperty("scroll-behavior");
    };
  }, []);

  return null;
}