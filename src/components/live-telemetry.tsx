"use client";

import { useEffect, useState } from "react";

export function LiveTelemetry() {
  const [fps, setFps] = useState(60);
  const [dpr, setDpr] = useState(1);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setDpr(Math.min(window.devicePixelRatio || 1, 2));

    let frameCount = 0;
    let lastTime = performance.now();
    let raf = 0;

    const measure = (now: number) => {
      frameCount++;
      if (now - lastTime >= 1000) {
        setFps(Math.round((frameCount * 1000) / (now - lastTime)));
        frameCount = 0;
        lastTime = now;
      }
      raf = requestAnimationFrame(measure);
    };
    raf = requestAnimationFrame(measure);

    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-t border-line/30 pt-4 font-mono text-[0.62rem] tracking-wider text-mute/80"
      aria-label="Live System Telemetry"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1.5 text-volt">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" />
          SYS: 200_OK
        </span>
        <span className="text-line">/</span>
        <span>FPS: {fps}.0</span>
      </div>

      <div className="hidden sm:flex items-center gap-3 text-mute/60">
        <span>SECURITY: CSP_HASHED</span>
        <span className="text-line">/</span>
        <span>HOST: CLOUDFLARE_PAGES</span>
      </div>
    </div>
  );
}