"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { type Locale, type Project, work } from "@/content/site";
import { clamp } from "@/lib/math";
import { DRIFT, type DriftSlot } from "@/lib/drift-layout";

interface Props {
  project: Project;
  slot: DriftSlot;
  locale: Locale;
  disableMotion: boolean;
  isOpening?: boolean;
  liRef?: (node: HTMLLIElement | null) => void;
  buttonRef?: (node: HTMLButtonElement | null) => void;
  onOpen: (slug: string, trigger: HTMLButtonElement | null) => void;
}

export function DriftCard({
  project,
  slot,
  locale,
  disableMotion,
  isOpening = false,
  liRef,
  buttonRef,
  onOpen,
}: Props) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const ctrl = work.driftControls;
  const ariaLabel = `${project.code}, ${project.title[locale]}, ${ctrl.openCardSuffix[locale]}`;

  useLayoutEffect(() => {
    if (imgRef.current) {
      imgRef.current.style.setProperty("--focal", project.cover.focal ?? "50% 50%");
    }
  }, [project.cover.focal]);

  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;

    const resetTilt = () => {
      btn.style.setProperty("--card-rx", "0deg");
      btn.style.setProperty("--card-ry", "0deg");
    };

    if (disableMotion) {
      resetTilt();
      return;
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) {
      resetTilt();
      return;
    }

    let rafId = 0;
    let curRx = 0;
    let curRy = 0;
    let targetRx = 0;
    let targetRy = 0;

    const step = () => {
      curRx += (targetRx - curRx) * 0.18;
      curRy += (targetRy - curRy) * 0.18;
      btn.style.setProperty("--card-rx", `${curRx.toFixed(2)}deg`);
      btn.style.setProperty("--card-ry", `${curRy.toFixed(2)}deg`);
      if (Math.abs(targetRx - curRx) < 0.03 && Math.abs(targetRy - curRy) < 0.03) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    const ensureLoop = () => {
      if (!rafId) rafId = window.requestAnimationFrame(step);
    };

    const onMove = (e: PointerEvent) => {
      const r = btn.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const nx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      const ny = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      targetRx = -ny * DRIFT.tiltDeg;
      targetRy = nx * DRIFT.tiltDeg;
      ensureLoop();
    };

    const onLeave = () => {
      targetRx = 0;
      targetRy = 0;
      ensureLoop();
    };

    btn.addEventListener("pointermove", onMove, { passive: true });
    btn.addEventListener("pointerleave", onLeave, { passive: true });
    btn.addEventListener("blur", onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      btn.removeEventListener("pointermove", onMove);
      btn.removeEventListener("pointerleave", onLeave);
      btn.removeEventListener("blur", onLeave);
      resetTilt();
    };
  }, [disableMotion]);

  return (
    <li
      ref={liRef}
      className="drift-slot"
      data-depth={slot.depth}
      data-accent={project.accent}
    >
      <div className="drift-intro">
        <div className="drift-float">
          <button
            ref={(node) => {
              btnRef.current = node;
              buttonRef?.(node);
            }}
            type="button"
            onClick={() => onOpen(project.slug, btnRef.current)}
            aria-label={ariaLabel}
            className={`drift-card group relative block w-full aspect-[16/10] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt ${
              isOpening ? "is-opening" : ""
            }`}
            data-depth={slot.depth}
            data-accent={project.accent}
          >
            <span className="drift-card-frame relative block h-full w-full overflow-hidden bg-ink">
              <img
                ref={imgRef}
                src={project.cover.src}
                width={project.cover.width}
                height={project.cover.height}
                decoding="async"
                loading="eager"
                alt=""
                className="drift-card-img h-full w-full object-cover"
              />
              <span className="drift-grade pointer-events-none" aria-hidden="true" />
              <span className="drift-scanlines pointer-events-none" aria-hidden="true" />
            </span>

            <span className="drift-chip pointer-events-none font-mono text-[0.6rem] sm:text-[0.65rem] tracking-[0.14em] text-bone">
              <span className="reticle-corner c-tl drift-bracket" aria-hidden="true" />
              <span className="reticle-corner c-tr drift-bracket" aria-hidden="true" />
              <span className="reticle-corner c-br drift-bracket" aria-hidden="true" />
              <span className="reticle-corner c-bl drift-bracket" aria-hidden="true" />
              <span className="shrink-0 text-crimson-hi font-bold">{project.code}</span>
              <span className="shrink-0 text-line mx-1.5" aria-hidden="true">·</span>
              <span className="truncate max-w-[18ch]">{project.title[locale]}</span>
            </span>
          </button>
        </div>
      </div>
    </li>
  );
}
