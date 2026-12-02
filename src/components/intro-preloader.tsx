"use client";

import { useEffect, useRef, useState, useCallback } from "react";

import { ui, type Locale } from "@/content/site";
import { playBlip, playClick, playSuccess } from "@/lib/sound";

const SESSION_KEY = "iay_intro_seen_v1";

interface GreetingItem {
  word: string;
  colorClass: string;
  isName?: boolean;
}

const GREETINGS: readonly GreetingItem[] = [
  {
    word: "HALO",
    colorClass: "text-crimson drop-shadow-[0_0_35px_rgba(225,29,63,0.4)]",
  },
  {
    word: "こんにちは",
    colorClass: "text-bone drop-shadow-[0_0_35px_rgba(240,237,230,0.3)]",
  },
  {
    word: "HELLO",
    colorClass: "text-volt drop-shadow-[0_0_35px_rgba(74,130,255,0.4)]",
  },
  {
    word: "ようこそ",
    colorClass: "text-bone drop-shadow-[0_0_35px_rgba(240,237,230,0.3)]",
  },
] as const;

export function IntroPreloader({ locale }: { locale: Locale }) {
  const [progress, setProgress] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [isGlitching, setIsGlitching] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const exitingRef = useRef(false);

  const finishIntro = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setProgress(100);
    setWordIndex(GREETINGS.length - 1);
    setIsExiting(true);

    try {
      sessionStorage.setItem(SESSION_KEY, "true");
      document.documentElement.dataset.introSeen = "true";
    } catch {
      // storage unavailable
    }

    playClick();

    // Remove from DOM after curtain slide-up completes (850ms)
    setTimeout(() => {
      setIsDismissed(true);
    }, 850);
  }, []);

  useEffect(() => {
    // Check if user already saw the intro in this session or prefers reduced motion
    try {
      const seen = sessionStorage.getItem(SESSION_KEY) === "true";
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (seen || reduced) {
        document.documentElement.dataset.introSeen = "true";
        setIsDismissed(true);
        return;
      }
    } catch {
      // ignore
    }

    // Keyboard shortcut to skip
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // ── Non-linear Cinematic Pacing (~3000ms Total) ──
    // Phase 1 (0ms - 2200ms): 0% to 88% (steady smooth climb)
    // Phase 2 (2200ms - 2650ms): 88% to 99% (deliberate micro-scan deceleration)
    // Phase 3 (2650ms - 2950ms): Dramatic 99% hold (finalizing security protocols)
    // Phase 4 (2950ms): Snaps to 100% with audio cue & exit trigger!
    const startTime = performance.now();
    let lastWordStep = -1;
    let animId = 0;

    const tick = (now: number) => {
      if (exitingRef.current) return;
      const elapsed = now - startTime;

      let pct = 0;
      if (elapsed < 2200) {
        pct = Math.floor((elapsed / 2200) * 88);
      } else if (elapsed < 2650) {
        pct = 88 + Math.floor(((elapsed - 2200) / 450) * 11);
      } else if (elapsed < 2950) {
        pct = 99; // Dramatic 99% pause
      } else {
        pct = 100;
      }

      pct = Math.max(0, Math.min(100, pct));
      setProgress(pct);

      // Word indexing across 5 stages:
      // 0..19%   -> HALO (Crimson)
      // 20..39%  -> HELLO (Volt Blue)
      // 40..59%  -> こんにちは (Bone White)
      // 60..79%  -> ようこそ (Crimson-Hi)
      // 80..100% -> IRFAN ADI YUWONO (White + Crimson "Adi")
      const step = Math.min(GREETINGS.length - 1, Math.floor((pct / 100) * GREETINGS.length));
      if (step !== lastWordStep) {
        lastWordStep = step;
        setWordIndex(step);
        setIsGlitching(true);
        playBlip(960 + step * 160, 0.03);
        setTimeout(() => setIsGlitching(false), 95);
      }

      if (elapsed >= 3000) {
        playSuccess();
        finishIntro();
        return;
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [finishIntro]);

  if (isDismissed) return null;

  const current = GREETINGS[wordIndex]!;

  // Telemetry string based on progress percentage across 5 stages
  const telemetry =
    progress < 25
      ? ui.introTelemetry.t1[locale]
      : progress < 50
      ? ui.introTelemetry.t2[locale]
      : progress < 75
      ? ui.introTelemetry.t3[locale]
      : progress < 100
      ? ui.introTelemetry.t4[locale]
      : ui.introTelemetry.t5[locale];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Multiverse System Initialization"
      onClick={finishIntro}
      className={`intro-preloader fixed inset-0 z-[120] flex flex-col justify-between p-6 sm:p-12 bg-void select-none transition-transform duration-800 ${
        isExiting ? "-translate-y-full pointer-events-none" : "translate-y-0 pointer-events-auto"
      }`}
      style={{
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Spider-Verse Ben-Day dot matrix backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(240, 237, 230, 0.08) 1.25px, transparent 1.6px)",
          backgroundSize: "16px 16px",
        }}
        aria-hidden="true"
      />

      {/* Corner HUD Reticle Brackets */}
      <span className="pointer-events-none absolute left-4 top-4 h-3.5 w-3.5 border-l-2 border-t-2 border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute right-4 top-4 h-3.5 w-3.5 border-r-2 border-t-2 border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-4 left-4 h-3.5 w-3.5 border-b-2 border-l-2 border-crimson/80" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-4 right-4 h-3.5 w-3.5 border-b-2 border-r-2 border-crimson/80" aria-hidden="true" />

      {/* Top Header Bar */}
      <header className="relative z-10 flex items-center justify-between font-mono text-[0.65rem] tracking-widest text-mute uppercase">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-crimson animate-pulse shadow-[0_0_8px_var(--color-crimson)]" />
          <span className="text-bone/90 font-semibold">SYS.INIT // MULTIVERSE_WEAVE</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishIntro();
          }}
          className="border border-line/60 bg-ink/70 px-3 py-1 text-mute hover:border-crimson hover:text-crimson-hi transition-colors cursor-pointer"
        >
          [ {ui.skipIntro[locale]} ]
        </button>
      </header>

      {/* Pure Editorial Center Stage (No Clutter, Focus Exclusively on Colored Typography) */}
      <main className="relative z-10 my-auto text-center flex items-center justify-center">
        <div className="overflow-hidden py-4 px-2">
          <h1
            className={`display text-[clamp(3.5rem,11vw,8.5rem)] font-extrabold uppercase tracking-tight transition-all duration-200 ${
              current.colorClass
            } ${
              isGlitching
                ? "scale-[1.03] [text-shadow:-4px_0_#e11d3f,4px_0_#4a82ff]"
                : "scale-100"
            }`}
          >
            {current.isName ? (
              <span>
                <span className="text-white">Irfan </span>
                <span className="text-crimson drop-shadow-[0_0_35px_rgba(225,29,63,0.6)]">Adi </span>
                <span className="text-white">Yuwono</span>
              </span>
            ) : (
              current.word
            )}
          </h1>
        </div>
      </main>

      {/* Bottom Telemetry & Progress Counter Bar */}
      <footer className="relative z-10 font-mono">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[0.62rem] uppercase tracking-widest text-mute/70">
                STATUS TELEMETRY:
              </span>
              {progress === 99 && (
                <span className="tag !text-[0.55rem] !py-0 !px-1.5 !border-crimson !text-crimson-hi animate-pulse">
                  CALIBRATING 99%
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-volt uppercase tracking-wider font-semibold">
              {telemetry}
            </p>
          </div>

          {/* Large Tabular Percentage Readout */}
          <div className="text-right flex items-baseline gap-1">
            <span className="text-4xl sm:text-5xl font-black tabular-nums text-bone tracking-tighter">
              {String(progress).padStart(2, "0")}
            </span>
            <span className="text-xl font-normal text-mute">%</span>
          </div>
        </div>

        {/* Laser Hairline Progress Bar with Hot Glowing Head */}
        <div className="relative h-[2.5px] w-full bg-line/30 overflow-hidden rounded-full">
          <div
            className="h-full bg-gradient-to-r from-crimson via-crimson-hi to-volt transition-all duration-75 shadow-[0_0_12px_var(--color-crimson)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </footer>
    </div>
  );
}