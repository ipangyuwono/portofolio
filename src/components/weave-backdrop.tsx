"use client";

import { useEffect, useRef } from "react";

/**
 * Mounts the fixed full-page Three.js layer.
 *
 * - Everything 3D (three, GSAP, the scene) is a dynamic import started when the browser is
 *   idle, so the DOM content is interactive first and the CSS web pattern is the fallback.
 * - The canvas is created imperatively inside the effect and removed on cleanup. A canvas
 *   whose context was force-lost can never get a new one, so re-mounting (StrictMode, route
 *   changes) always gets a fresh element.
 * - Any failure (no WebGL, shader error, lost chunk) is swallowed: the page stays fully usable.
 */
export function WeaveBackdrop() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let cancelled = false;
    let teardown: (() => void) | undefined;

    const boot = async () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        canvas.tabIndex = -1;
        el.appendChild(canvas);

        const [{ WeaveWorld }, { bindScrollSync }] = await Promise.all([import("@/three/world"), import("@/three/scroll-sync")]);
        if (cancelled) {
          canvas.remove();
          return;
        }

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let world: InstanceType<typeof WeaveWorld>;
        try {
          world = new WeaveWorld({ canvas, reducedMotion });
        } catch {
          canvas.remove(); // WebGL unavailable → keep the CSS fallback
          if (typeof document !== "undefined") {
            document.documentElement.dataset.webglFailed = "true";
          }
          return;
        }

        const sync = bindScrollSync(world);
        world.start();
        // Two frames: the first one compiles shaders; fade in only once something real is painted.
        requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute("data-ready", "true")));

        // Webfonts and lazy media change section heights; keep the camera route aligned with the layout.
        void document.fonts?.ready.then(() => !cancelled && sync.refresh());
        const onLoad = () => sync.refresh();
        window.addEventListener("load", onLoad, { once: true });

        teardown = () => {
          window.removeEventListener("load", onLoad);
          sync.destroy();
          world.dispose();
          canvas.remove();
          el.removeAttribute("data-ready");
        };
        if (cancelled) teardown();
      } catch {
        /* decorative layer only */
      }
    };

    // Safari has no requestIdleCallback; fall back to a short timeout.
    const hasIdle = "requestIdleCallback" in window;
    const handle = hasIdle ? window.requestIdleCallback(() => void boot(), { timeout: 1200 }) : window.setTimeout(() => void boot(), 250);

    return () => {
      cancelled = true;
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      teardown?.();
    };
  }, []);

  return <div ref={host} className="weave" aria-hidden="true" />;
}