"use client";

import { useEffect, useRef, useState } from "react";
import { type Locale, type Project, work } from "@/content/site";
import { useDriftLayout } from "@/hooks/use-drift-layout";
import { usePointerParallax } from "@/hooks/use-pointer-parallax";
import { DRIFT } from "@/lib/drift-layout";
import { formatKaryaHash } from "@/lib/showcase-nav";
import { ArrowUpRight } from "../icons";
import { DriftCard } from "./drift-card";
import { DriftHud } from "./drift-hud";
import { DriftSparks } from "./drift-sparks";

export interface StageStrategyProps {
  projects: readonly Project[];
  locale: Locale;
  compact?: boolean;
  headingId: string;
  disableMotion: boolean;
  lowTier: boolean;
  cardButtonsRef: React.MutableRefObject<Array<HTMLButtonElement | null>>;
  openingSlug: string | null;
  onOpen: (slug: string, trigger?: HTMLButtonElement | null) => void;
}

export function DriftStage({
  projects,
  locale,
  compact = false,
  headingId,
  disableMotion,
  lowTier,
  cardButtonsRef,
  openingSlug,
  onOpen,
}: StageStrategyProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const centerSafeRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [hasEntered, setHasEntered] = useState(false);

  const { visibleProjects, slots, isReady, isMobile, registerSlotRef } = useDriftLayout({
    projects,
    stageRef,
    safeRef: centerSafeRef,
  });

  usePointerParallax(stageRef, {
    maxPx: DRIFT.parallaxPx,
    disabled: disableMotion || !isReady,
  });

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setHasEntered(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const resetScrollVar = () => stage.style.setProperty("--p", "0");
    if (disableMotion) {
      resetScrollVar();
      return;
    }

    let killed = false;
    let st: { kill: () => void } | undefined;

    void import("@/lib/gsap").then(({ ScrollTrigger }) => {
      if (killed) return;
      const inPanorama = Boolean(stage.closest(".horizontal-slide"));
      if (inPanorama) {
        resetScrollVar();
        return;
      }
      st = ScrollTrigger.create({
        trigger: stage,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          stage.style.setProperty("--p", ((self.progress - 0.5) * 2).toFixed(4));
        },
      });
    });

    return () => {
      killed = true;
      st?.kill();
      resetScrollVar();
    };
  }, [disableMotion]);

  const titleLines = work.heroTitle[locale];
  const fullTitle = titleLines.join(" ");
  const ctrl = work.driftControls;
  const firstProject = projects[0];
  const densityMode = visibleProjects.length <= 5 ? "sparse" : "dense";

  return (
    <div
      ref={stageRef}
      role="region"
      aria-label={ctrl.stageAria[locale]}
      className={`drift-stage relative overflow-clip ${compact ? "drift-compact" : ""}`}
      data-ready={isReady ? "true" : "false"}
      data-entered={hasEntered ? "true" : "false"}
      data-motion-paused={disableMotion ? "true" : "false"}
      data-governor={lowTier ? "low" : "ok"}
      data-density={densityMode}
    >
      <DriftSparks isMobile={isMobile} />
      <DriftHud locale={locale} totalProjects={projects.length} />

      <ul aria-label={ctrl.listAria[locale]} className="drift-list">
        {visibleProjects.map((project, idx) => {
          const slot = slots[idx] ?? {
            x: 50,
            y: 20,
            depth: 3 as const,
            rot: 0,
            order: idx,
          };
          const projectIdx = projects.indexOf(project);
          const safeRefIdx = projectIdx >= 0 ? projectIdx : idx;

          return (
            <DriftCard
              key={project.slug}
              project={project}
              slot={slot}
              locale={locale}
              disableMotion={disableMotion}
              isOpening={openingSlug === project.slug}
              liRef={registerSlotRef(idx)}
              buttonRef={(btn) => {
                cardButtonsRef.current[safeRefIdx] = btn;
              }}
              onOpen={(slug, trigger) => onOpen(slug, trigger)}
            />
          );
        })}
      </ul>

      <div className="drift-center-wrap">
        <div
          ref={centerSafeRef}
          className="drift-center-box flex flex-col items-center text-center"
        >
          <p className="kicker flex items-center gap-2.5 !tracking-[0.16em] sm:!tracking-[0.22em]">
            <span className="h-1.5 w-1.5 rounded-full bg-crimson" aria-hidden="true" />
            <span>{work.heroKicker[locale]}</span>
          </p>

          <h2
            id={headingId}
            className={`display section-hero-name mt-3 ${
              compact ? "!text-[clamp(2rem,4.3vw,3.3rem)]" : "!text-[clamp(2.2rem,5vw,4rem)]"
            }`}
            aria-label={fullTitle}
          >
            {titleLines.map((line, i) => (
              <span
                key={i}
                className={`block ${i === 1 ? "l2" : i === 2 ? "l3" : ""}`}
              >
                {line}
              </span>
            ))}
          </h2>

          <p className="lead mt-3 sm:mt-4 max-w-md sm:max-w-lg text-sm sm:text-base text-bone/85">
            {work.heroLead[locale]}
          </p>

          {firstProject && (
            <div className="mt-5 sm:mt-6">
              <button
                ref={ctaRef}
                type="button"
                onClick={() => onOpen(firstProject.slug, ctaRef.current)}
                className="btn btn-primary rounded-full !px-6 !py-2.5 font-mono text-xs uppercase tracking-widest cursor-pointer"
              >
                <span>{ctrl.ctaOpenFirst[locale]}</span>
                <ArrowUpRight className="arrow" />
              </button>
            </div>
          )}
        </div>
      </div>

      <noscript>
        <div className="border border-line bg-ink/90 p-6 space-y-4">
          <p className="font-mono text-xs text-mute">{ctrl.fallbackNote[locale]}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {projects.map((p) => (
              <li key={p.slug}>
                <a
                  href={formatKaryaHash(p.slug)}
                  className="block border border-line/70 p-3 text-sm text-bone hover:border-crimson"
                >
                  <span className="font-mono text-xs text-crimson-hi mr-2">{p.code}</span>
                  <span>{p.title[locale]}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </noscript>
    </div>
  );
}
