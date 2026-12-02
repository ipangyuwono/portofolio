"use client";

import { useEffect, useState } from "react";

export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let ticking = false;

    const updateScrollProgress = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const maxScroll = Math.max(docHeight - winHeight, 1);
      const pct = Math.min(Math.max(scrollY / maxScroll, 0), 1);

      setProgress(pct);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollProgress);
        ticking = true;
      }
    };

    // Initial update
    updateScrollProgress();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      role="progressbar"
      aria-label="Scroll Progress"
      aria-valuenow={Math.round(progress * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="fixed left-0 right-0 top-0 z-[100] h-[3px] pointer-events-none select-none overflow-hidden"
    >
      {/* Background track (semi-translucent) */}
      <div className="absolute inset-0 bg-void/50 backdrop-blur-xs" />

      {/* Progress Laser Bar */}
      <div
        className="h-full w-full bg-gradient-to-r from-crimson via-crimson-hi to-volt shadow-[0_0_12px_var(--color-crimson)] transition-transform duration-75 will-change-transform"
        style={{
          transform: `scaleX(${progress})`,
          transformOrigin: "left",
        }}
      />

      {/* Hot Glowing Tip at the leading edge */}
      {progress > 0.005 && progress < 0.999 && (
        <div
          className="absolute top-0 bottom-0 w-3 -translate-x-full bg-white blur-[2px] opacity-80"
          style={{
            left: `${progress * 100}%`,
          }}
        />
      )}
    </div>
  );
}
