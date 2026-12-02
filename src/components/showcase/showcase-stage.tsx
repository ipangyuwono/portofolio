"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { type Locale, type Project, work } from "@/content/site";
import { useCoverflow } from "@/hooks/use-coverflow";
import { playWhoosh } from "@/lib/sound";
import {
  nextShowcaseIndex,
  prevShowcaseIndex,
  SHOWCASE,
  SHOWCASE_VARIANT,
  type ShowcaseVariant,
} from "@/lib/showcase-nav";
import { pickInitialTier, TIERS } from "@/three/governor";
import { CoverflowStage } from "./coverflow-stage";
import { DriftStage } from "./drift-stage";
import { ProjectDialog, type ProjectDialogHandle } from "./project-dialog";

interface Props {
  locale: Locale;
  projects?: readonly Project[];
  compact?: boolean;
  headingId?: string;
  variant?: ShowcaseVariant;
}

/**
 * Shared Section 02 Showcase Coordinator switching between `'drift'` and `'coverflow'`.
 */
export function ShowcaseStage({
  locale,
  projects = work.projects,
  compact = false,
  headingId = "work-title",
  variant = SHOWCASE_VARIANT,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cardButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const lastOpenerElRef = useRef<HTMLElement | null>(null);
  const dialogHandleRef = useRef<ProjectDialogHandle>(null);

  const [activeVariant, setActiveVariant] = useState<ShowcaseVariant>(variant);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lowTier, setLowTier] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [openingSlug, setOpeningSlug] = useState<string | null>(null);

  const slugs = useMemo(() => projects.map((p) => p.slug), [projects]);
  const coverflow = useCoverflow({ slugs, enableDeepLink: SHOWCASE.deepLink });

  useEffect(() => {
    setActiveVariant(variant);
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("variant");
    if (param === "coverflow" || param === "drift") {
      setActiveVariant(param);
    }
  }, [variant]);

  const count = projects.length;
  const openIdx = coverflow.openIndex;
  const openProject = openIdx !== null ? projects[openIdx] ?? null : null;
  const disableMotion = reducedMotion || lowTier || isOffscreen || isTabHidden;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

    const evaluateEnvironment = () => {
      const rm = mq.matches;
      setReducedMotion(rm);
      const tierIdx = pickInitialTier({
        cores: nav.hardwareConcurrency,
        memoryGb: nav.deviceMemory,
        saveData: nav.connection?.saveData,
        coarsePointer: coarse,
        width: window.innerWidth,
        reducedMotion: rm,
      });
      const tierName = TIERS[tierIdx]?.name ?? "high";
      const attrLow = document.documentElement.dataset.tier === "low";
      setLowTier(tierName === "low" || attrLow);
    };

    evaluateEnvironment();
    mq.addEventListener("change", evaluateEnvironment);

    const onVisibility = () => setIsTabHidden(document.hidden);
    setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mq.removeEventListener("change", evaluateEnvironment);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setIsOffscreen(!(entry?.isIntersecting ?? true));
      },
      { threshold: 0.08 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const handleOpenBySlug = useCallback(
    (slug: string, trigger?: HTMLButtonElement | null) => {
      const targetIndex = projects.findIndex((p) => p.slug === slug);
      const resolvedIdx = targetIndex >= 0 ? targetIndex : 0;
      const opener = trigger ?? cardButtonsRef.current[resolvedIdx] ?? null;
      lastOpenerElRef.current = opener;

      playWhoosh();

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };

      if (doc.startViewTransition && !reducedMotion && !lowTier && opener) {
        setOpeningSlug(slug);
        opener.classList.add("is-opening");
        try {
          const vt = doc.startViewTransition(() => {
            flushSync(() => {
              opener.classList.remove("is-opening");
              setOpeningSlug(null);
              coverflow.openDialog(resolvedIdx);
            });
            dialogHandleRef.current?.showModal();
          });
          void vt.finished.finally(() => {
            opener.classList.remove("is-opening");
            setOpeningSlug(null);
          });
          return;
        } catch {
          opener.classList.remove("is-opening");
          setOpeningSlug(null);
        }
      }

      coverflow.openDialog(resolvedIdx);
      dialogHandleRef.current?.showModal();
    },
    [coverflow, lowTier, projects, reducedMotion],
  );

  const handleRestoreFocus = useCallback(() => {
    window.requestAnimationFrame(() => {
      const el = lastOpenerElRef.current;
      if (el && el.isConnected) {
        el.focus();
        return;
      }
      const idx = coverflow.lastTriggerIndexRef.current;
      if (idx !== null) {
        cardButtonsRef.current[idx]?.focus();
      }
    });
  }, [coverflow.lastTriggerIndexRef]);

  const prevProject =
    openIdx !== null && count > 1
      ? projects[prevShowcaseIndex(openIdx, count)] ?? null
      : null;
  const nextProject =
    openIdx !== null && count > 1
      ? projects[nextShowcaseIndex(openIdx, count)] ?? null
      : null;

  return (
    <div ref={hostRef} className="showcase-host" data-variant={activeVariant}>
      {activeVariant === "drift" ? (
        <DriftStage
          projects={projects}
          locale={locale}
          compact={compact}
          headingId={headingId}
          disableMotion={disableMotion}
          lowTier={lowTier}
          cardButtonsRef={cardButtonsRef}
          openingSlug={openingSlug}
          onOpen={handleOpenBySlug}
        />
      ) : (
        <CoverflowStage
          projects={projects}
          locale={locale}
          compact={compact}
          headingId={headingId}
          disableMotion={disableMotion}
          lowTier={lowTier}
          controller={coverflow}
          cardButtonsRef={cardButtonsRef}
          openingSlug={openingSlug}
          isDialogOpen={openIdx !== null}
          onOpen={handleOpenBySlug}
        />
      )}

      <ProjectDialog
        ref={dialogHandleRef}
        locale={locale}
        project={openProject}
        activeIndex={openIdx}
        totalProjects={count}
        prevProject={prevProject}
        nextProject={nextProject}
        onClose={() => coverflow.closeDialog()}
        onStep={(dir) => coverflow.stepDialog(dir)}
        onRestoreFocus={handleRestoreFocus}
      />
    </div>
  );
}
