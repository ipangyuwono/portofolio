"use client";

import { useEffect, useRef } from "react";

/**
 * Precision Cyber Reticle Cursor:
 * - Instant inner laser micro-dot
 * - Damped outer crosshair brackets with smooth inertia tracking
 * - Target-locking expansion on links, buttons, and cards
 * - Click shockwave pulse
 * - Automatically completely disabled on touch devices and prefers-reduced-motion
 */
export function CyberCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isFine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFine || reduced) return;

    const dot = dotRef.current;
    const reticle = reticleRef.current;
    if (!dot || !reticle) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let raf = 0;
    let isVisible = false;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        dot.style.opacity = "1";
        reticle.style.opacity = "1";
        currentX = targetX;
        currentY = targetY;
      }

      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    };

    const loop = () => {
      // Smooth inertia lerp for the outer reticle
      currentX += (targetX - currentX) * 0.2;
      currentY += (targetY - currentY) * 0.2;
      reticle.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onOver = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      const interactive = el.closest("a, button, [role='button'], input, textarea, select, .btn, .chip, .project, .tag");
      if (interactive) {
        reticle.dataset.locked = "true";
        dot.dataset.locked = "true";
      } else {
        delete reticle.dataset.locked;
        delete dot.dataset.locked;
      }
    };

    const onDown = () => {
      reticle.dataset.click = "true";
    };

    const onUp = () => {
      delete reticle.dataset.click;
    };

    const onLeave = () => {
      isVisible = false;
      dot.style.opacity = "0";
      reticle.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="cyber-cursor-dot" aria-hidden="true" />
      <div ref={reticleRef} className="cyber-cursor-reticle" aria-hidden="true">
        <span className="reticle-corner c-tl" />
        <span className="reticle-corner c-tr" />
        <span className="reticle-corner c-br" />
        <span className="reticle-corner c-bl" />
      </div>
    </>
  );
}