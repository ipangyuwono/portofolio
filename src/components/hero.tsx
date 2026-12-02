"use client";

import { useEffect, useState } from "react";
import { hero, SECTION_IDS, ui, type Locale } from "@/content/site";
import { playClick } from "@/lib/sound";
import { ArrowDown, Download } from "./icons";

const ROTATING_ROLES: Record<Locale, string[]> = {
  id: [
    "Full Stack Developer",
    "Proprietary Trader",
    "Mobile Developer",
    "System Architect",
    "Creative Tech Engineer",
  ],
  en: [
    "Full Stack Developer",
    "Proprietary Trader",
    "Mobile Developer",
    "System Architect",
    "Creative Tech Engineer",
  ],
  ja: [
    "フルスタック開発者",
    "プロップトレーダー",
    "モバイル開発者",
    "システム設計士",
    "クリエイティブ技術者",
  ],
};

export function Hero({ locale }: { locale: Locale }) {
  const roles = ROTATING_ROLES[locale];
  const [roleIndex, setRoleIndex] = useState(0);
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const interval = setInterval(() => {
      setIsGlitching(true);
      setTimeout(() => {
        setRoleIndex((prev) => (prev + 1) % roles.length);
        setIsGlitching(false);
      }, 120);
    }, 2800);

    return () => clearInterval(interval);
  }, [roles.length]);

  return (
    <section id={SECTION_IDS.hero} data-station="hero" className="relative flex min-h-svh flex-col justify-end pb-10 pt-32 sm:pb-14">
      {/* Subtle Neo-Tokyo cyber-kanji vertical watermark accent */}
      <div
        className="pointer-events-none absolute right-4 top-24 select-none font-mono text-[0.68rem] tracking-[0.45em] text-bone/[0.04] sm:right-8 sm:top-28"
        style={{ writingMode: "vertical-rl" }}
        aria-hidden="true"
      >
        電脳網 // 直観と規律 // 体系的開発
      </div>

      <div className="wrap">
        <div className="rise rise-1 mb-5 flex items-center justify-between border-b border-line/30 pb-3">
          <p className="kicker flex items-center gap-2.5 !tracking-[0.14em] sm:!tracking-[0.2em]">
            <span className="dot-live shrink-0" aria-hidden="true" />
            {hero.availability[locale]}
          </p>
        </div>

        <h1 className="display hero-name rise rise-2">
          <span className="block">Irfan</span>{" "}
          <span className="l2 block">Adi</span>{" "}
          <span className="l3 block">Yuwono</span>
        </h1>

        <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-12 lg:items-end">
          <div className="scrim lg:col-span-9">
            {/* Dynamic Rotating Roles: Full Stack Developer, Trader, Mobile Dev, etc */}
            <div className="rise rise-3 flex items-center gap-2 font-mono text-sm uppercase tracking-[0.22em] text-crimson-hi">
              <span className="text-volt font-bold animate-pulse">❯_</span>
              <span
                className={`transition-all duration-150 inline-block font-semibold ${
                  isGlitching ? "opacity-30 translate-x-1 text-volt" : "opacity-100 translate-x-0 text-crimson-hi"
                }`}
              >
                {roles[roleIndex]}
              </span>
            </div>
            <p className="lead rise rise-4 mt-3 max-w-2xl">{hero.proposition[locale]}</p>
            <div className="rise rise-5 mt-6 flex flex-wrap items-center gap-3">
              <a href={`#${SECTION_IDS.work}`} className="btn btn-primary" onClick={() => playClick()}>
                {hero.ctaWork[locale]}
                <ArrowDown className="arrow !translate-x-0" />
              </a>
              <a
                href="/cv-irfan-adi-yuwono.pdf"
                download="CV-Irfan-Adi-Yuwono.pdf"
                onClick={() => playClick()}
                className="btn border-line/60 hover:border-crimson hover:text-bone text-mute font-mono text-xs uppercase tracking-wider flex items-center gap-2 transition-colors"
                aria-label="Download CV Irfan Adi Yuwono PDF"
              >
                <Download className="h-3.5 w-3.5 text-crimson-hi" />
              </a>
            </div>
          </div>

          <p className="scroll-cue rise rise-6 hidden text-center font-mono text-[0.68rem] uppercase tracking-[0.3em] text-mute lg:col-span-2 lg:col-start-11 lg:block">
            {ui.scroll[locale]}
          </p>
        </div>
      </div>
    </section>
  );
}