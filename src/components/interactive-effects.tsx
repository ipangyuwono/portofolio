"use client";

import { useEffect } from "react";

import { playBlip, playClick } from "@/lib/sound";

const GLYPHS = "01<>_/*アイウエオカキクケコサシスセソXYZ#";

/**
 * High-performance ambient micro-interactions:
 *  1. Global cursor spotlight (--mouse-x, --mouse-y)
 *  2. Card-relative pointer spotlight (--card-x, --card-y on .project)
 *  3. Micro text scramble / cipher decryption on elements with [data-scramble]
 *
 * All interactions respect `prefers-reduced-motion` and run outside React render cycles.
 */
export function InteractiveEffects() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;

    const root = document.documentElement;
    let mouseRaf = 0;
    let lastX = -999;
    let lastY = -999;

    const onPointerMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (mouseRaf) return;
      mouseRaf = requestAnimationFrame(() => {
        root.style.setProperty("--mouse-x", `${lastX}px`);
        root.style.setProperty("--mouse-y", `${lastY}px`);
        root.dataset.pointerActive = "true";
        mouseRaf = 0;
      });
    };

    const onPointerLeave = () => {
      root.dataset.pointerActive = "false";
      root.style.setProperty("--mouse-x", "-999px");
      root.style.setProperty("--mouse-y", "-999px");
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true });

    // ── 2. Card-level spotlight tracking + 3D layered parallax ──
    const cards = Array.from(document.querySelectorAll<HTMLElement>(".project"));
    const cardCleanups: Array<() => void> = [];

    cards.forEach((card) => {
      let cardRaf = 0;
      const onCardMove = (e: PointerEvent) => {
        if (cardRaf) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const normX = (x / rect.width - 0.5) * 2;
        const normY = (y / rect.height - 0.5) * 2;
        cardRaf = requestAnimationFrame(() => {
          card.style.setProperty("--card-x", `${x}px`);
          card.style.setProperty("--card-y", `${y}px`);
          card.style.setProperty("--card-rx", `${-normY * 4}deg`);
          card.style.setProperty("--card-ry", `${normX * 5}deg`);
          cardRaf = 0;
        });
      };
      const onCardLeave = () => {
        card.style.removeProperty("--card-x");
        card.style.removeProperty("--card-y");
        card.style.removeProperty("--card-rx");
        card.style.removeProperty("--card-ry");
      };

      card.addEventListener("pointermove", onCardMove, { passive: true });
      card.addEventListener("pointerleave", onCardLeave, { passive: true });
      cardCleanups.push(() => {
        card.removeEventListener("pointermove", onCardMove);
        card.removeEventListener("pointerleave", onCardLeave);
      });
    });

    // ── 2b. Scroll Velocity Warp Detection ──
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let scrollTimeout = 0;

    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max(now - lastScrollTime, 1);
      const dy = Math.abs(window.scrollY - lastScrollY);
      const vel = (dy / dt) * 1000;
      lastScrollY = window.scrollY;
      lastScrollTime = now;

      if (vel > 1600 && !reduced) {
        root.dataset.warpScroll = "true";
        window.clearTimeout(scrollTimeout);
        scrollTimeout = window.setTimeout(() => {
          delete root.dataset.warpScroll;
        }, 300);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // ── 3. Text scramble on hover ──
    const scrambleCleanups: Array<() => void> = [];
    if (!reduced) {
      const scrambleTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-scramble]"));

      scrambleTargets.forEach((target) => {
        const onEnter = () => {
          if (target.dataset.scrambling === "true") return;
          const original = target.dataset.originalText || target.textContent || "";
          if (!original) return;
          target.dataset.originalText = original;
          target.dataset.scrambling = "true";

          const length = original.length;
          const duration = 280;
          const start = performance.now();

          const step = (now: number) => {
            const progress = Math.min(1, (now - start) / duration);
            const resolved = Math.floor(progress * length);

            let out = "";
            for (let i = 0; i < length; i++) {
              if (original[i] === " ") {
                out += " ";
              } else if (i < resolved) {
                out += original[i];
              } else {
                out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
              }
            }
            target.textContent = out;

            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              target.textContent = original;
              delete target.dataset.scrambling;
            }
          };
          requestAnimationFrame(step);
        };

        target.addEventListener("pointerenter", onEnter, { passive: true });
        scrambleCleanups.push(() => target.removeEventListener("pointerenter", onEnter));
      });

      // ── 4. Magnetic Buttons (subtle elastic cursor attraction + acoustic clicks) ──
      const buttons = Array.from(document.querySelectorAll<HTMLElement>(".btn, .btn-primary, .chip"));
      buttons.forEach((btn) => {
        const onBtnEnter = () => playBlip(1050, 0.025);
        const onBtnClick = () => playClick();

        const onBtnMove = (e: PointerEvent) => {
          const rect = btn.getBoundingClientRect();
          const relX = e.clientX - (rect.left + rect.width / 2);
          const relY = e.clientY - (rect.top + rect.height / 2);
          btn.style.transform = `translate3d(${relX * 0.22}px, ${relY * 0.22}px, 0)`;
          const arrow = btn.querySelector<HTMLElement>(".arrow");
          if (arrow) arrow.style.transform = `translate3d(${relX * 0.12}px, ${relY * 0.12}px, 0)`;
        };
        const onBtnLeave = () => {
          btn.style.transform = "";
          const arrow = btn.querySelector<HTMLElement>(".arrow");
          if (arrow) arrow.style.transform = "";
        };

        btn.addEventListener("pointerenter", onBtnEnter, { passive: true });
        btn.addEventListener("pointerdown", onBtnClick, { passive: true });
        btn.addEventListener("pointermove", onBtnMove, { passive: true });
        btn.addEventListener("pointerleave", onBtnLeave, { passive: true });
        scrambleCleanups.push(() => {
          btn.removeEventListener("pointerenter", onBtnEnter);
          btn.removeEventListener("pointerdown", onBtnClick);
          btn.removeEventListener("pointermove", onBtnMove);
          btn.removeEventListener("pointerleave", onBtnLeave);
        });
      });
    }

    return () => {
      cancelAnimationFrame(mouseRaf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      cardCleanups.forEach((c) => c());
      scrambleCleanups.forEach((c) => c());
    };
  }, []);

  return (
    <>
      <div className="plasma-rift" aria-hidden="true">
        <div className="plasma-orb-crimson" />
        <div className="plasma-orb-volt" />
        <div className="plasma-orb-core" />
      </div>
      <div className="ambient-spotlight" aria-hidden="true" />
      <div className="halftone-screen" aria-hidden="true" />
      <div className="matrix-warp-streaks" aria-hidden="true" />
    </>
  );
}