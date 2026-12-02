"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { others, type Locale, type OtherSlide } from "@/content/site";
import { type CoverflowController, useCoverflow } from "@/hooks/use-coverflow";
import { toShowcaseItem } from "@/lib/showcase-adapters";
import { playWhoosh } from "@/lib/sound";
import {
  nextShowcaseIndex,
  prevShowcaseIndex,
  SHOWCASE,
  SHOWCASE_SECTIONS,
} from "@/lib/showcase-nav";
import { pickInitialTier, TIERS } from "@/three/governor";
import { DisciplineDetail } from "./discipline-detail";
import { OthersMarquee } from "./others-marquee";
import { ShowcaseCoverflow } from "./showcase-coverflow";
import { ShowcaseDialog, type ShowcaseDialogHandle } from "./showcase-dialog";

interface Props {
  locale: Locale;
  slides?: readonly OtherSlide[];
  compact?: boolean;
  detailHref?: string;
  controller?: CoverflowController;
  marqueeLabels?: readonly string[];
  onInteract?: () => void;
}

interface InnerProps {
  locale: Locale;
  slides: readonly OtherSlide[];
  compact: boolean;
  detailHref?: string;
  controller: CoverflowController;
  marqueeLabels: readonly string[];
  onInteract?: () => void;
}

/**
 * Section 05 ("05 / 06 — LAINNYA") 3D Coverflow "Universe Shard" Stage & ArchiveViewer Dialog Coordinator.
 * Mounts ArchiveViewer strictly inside the native <dialog> when active and uses deepLinkKey `'lainnya'`.
 */
export function OthersStage({
  locale,
  slides = others.slides,
  compact = false,
  detailHref,
  controller,
  marqueeLabels,
  onInteract,
}: Props) {
  const labels = useMemo(
    () => marqueeLabels ?? slides.map((s) => s.shortLabel[locale]),
    [locale, marqueeLabels, slides],
  );

  if (controller) {
    return (
      <OthersStageContent
        locale={locale}
        slides={slides}
        compact={compact}
        detailHref={detailHref}
        controller={controller}
        marqueeLabels={labels}
        onInteract={onInteract}
      />
    );
  }

  return (
    <OthersStageWithController
      locale={locale}
      slides={slides}
      compact={compact}
      detailHref={detailHref}
      marqueeLabels={labels}
      onInteract={onInteract}
    />
  );
}

function OthersStageWithController({
  locale,
  slides,
  compact,
  detailHref,
  marqueeLabels,
  onInteract,
}: Omit<InnerProps, "controller">) {
  const slugs = useMemo(() => slides.map((s) => s.id), [slides]);
  const controller = useCoverflow({
    slugs,
    enableDeepLink: SHOWCASE.deepLink,
    deepLinkKey: SHOWCASE_SECTIONS.lainnya.deepLinkKey,
  });

  return (
    <OthersStageContent
      locale={locale}
      slides={slides}
      compact={compact}
      detailHref={detailHref}
      controller={controller}
      marqueeLabels={marqueeLabels}
      onInteract={onInteract}
    />
  );
}

function OthersStageContent({
  locale,
  slides,
  compact,
  detailHref,
  controller,
  marqueeLabels,
  onInteract,
}: InnerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cardButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const lastOpenerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<ShowcaseDialogHandle>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [lowTier, setLowTier] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isFrameHovered, setIsFrameHovered] = useState(false);
  const [openingSlug, setOpeningSlug] = useState<string | null>(null);

  const items = useMemo(
    () => slides.map((disc, idx) => toShowcaseItem(disc, idx)),
    [slides],
  );

  const count = items.length;
  const openIdx = controller.openIndex;
  const openItem = openIdx !== null ? items[openIdx] ?? null : null;
  const openDiscipline = openIdx !== null ? slides[openIdx] ?? null : null;
  const disableMotion = reducedMotion || lowTier || isOffscreen || isTabHidden;
  const shouldAutoDrift = count > 2 && !isFrameHovered && !disableMotion && openIdx === null;

  useEffect(() => {
    if (!shouldAutoDrift) return;
    const timer = window.setInterval(() => {
      controller.prev();
    }, 3400);
    return () => window.clearInterval(timer);
  }, [shouldAutoDrift, controller, controller.activeIndex]);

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
      const targetIndex = items.findIndex((item) => item.slug === slug);
      const resolvedIdx = targetIndex >= 0 ? targetIndex : 0;
      const opener = trigger ?? cardButtonsRef.current[resolvedIdx] ?? null;
      lastOpenerRef.current = opener;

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
              controller.openDialog(resolvedIdx);
            });
            dialogRef.current?.showModal();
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

      controller.openDialog(resolvedIdx);
      dialogRef.current?.showModal();
    },
    [controller, items, lowTier, reducedMotion],
  );

  const handleRestoreFocus = useCallback(() => {
    window.requestAnimationFrame(() => {
      const el = lastOpenerRef.current;
      if (el && el.isConnected) {
        el.focus();
        return;
      }
      const idx = controller.lastTriggerIndexRef.current;
      if (idx !== null) {
        cardButtonsRef.current[idx]?.focus();
      }
    });
  }, [controller.lastTriggerIndexRef]);

  const prevItem =
    openIdx !== null && count > 1
      ? items[prevShowcaseIndex(openIdx, count)] ?? null
      : null;
  const nextItem =
    openIdx !== null && count > 1
      ? items[nextShowcaseIndex(openIdx, count)] ?? null
      : null;

  const ctrl = others.slideControls;

  return (
    <div
      ref={hostRef}
      className="showcase-host others-stage-host"
      data-section="others-coverflow"
      onPointerDownCapture={() => onInteract?.()}
      onKeyDownCapture={() => onInteract?.()}
    >
      <ShowcaseCoverflow
        items={items}
        locale={locale}
        compact={compact}
        scalePreset="others"
        captionVariant="others"
        hideCardLabel
        backgroundSlot={<OthersMarquee labels={marqueeLabels} lowTier={lowTier && !reducedMotion} />}
        carouselLabel={ctrl.carouselLabel[locale]}
        disableMotion={disableMotion}   
        lowTier={lowTier}
        controller={controller}
        cardButtonsRef={cardButtonsRef}
        openingSlug={openingSlug}
        isDialogOpen={openIdx !== null}
        onOpen=   {handleOpenBySlug}
        onHoverChange={setIsFrameHovered}
      />

      <ShowcaseDialog
        ref={dialogRef}
        locale={locale}
        item={openItem}
        activeIndex={openIdx}
        totalItems={count}
        prevItem={prevItem}
        nextItem={nextItem}
        titleId="discipline-dialog-title"
        closeLabel={ctrl.closeDialog[locale]}
        closeText={ctrl.dismissDialog[locale]}
        wide
        onClose={() => controller.closeDialog()}
        onStep={(dir) => controller.stepDialog(dir)}
        onRestoreFocus={handleRestoreFocus}
      >
        {openDiscipline && openItem && (
          <DisciplineDetail
            discipline={openDiscipline}
            item={openItem}
            allDisciplines={slides}
            locale={locale}
            titleId="discipline-dialog-title"
            detailHref={detailHref}
          />
        )}
      </ShowcaseDialog>
    </div>
  );
}