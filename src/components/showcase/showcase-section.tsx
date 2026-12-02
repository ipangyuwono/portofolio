"use client";

import { useCallback, useEffect, useId, useMemo, useReducer, useRef } from "react";
import { SECTION_IDS, showcase, type Locale, type ReelChapter } from "@/content/site";
import { useLabParams } from "@/hooks/use-lab-params";
import { useReelPlayer } from "@/hooks/use-reel-player";
import { emitShowcaseChapter } from "@/lib/events";
import { JP_KICKER } from "@/lib/showcase-nav";
import { createInitialReelState, REEL, reelReducer } from "@/lib/showcase-reel";
import { STATIONS } from "@/three/config";
import { ScrollScrubWords } from "../scroll-scrub-text";
import { KeyHints } from "./key-hints";
import { ReelCaption } from "./reel-caption";
import { ReelStage } from "./reel-stage";
import { ReelTimeline } from "./reel-timeline";
import { ScanNumeral } from "./scan-numeral";
import { SectionHeader } from "./section-header";
import { TheaterDialog } from "./theater-dialog";

interface ShowcaseSectionProps {
  locale: Locale;
  inPanorama?: boolean;
  headingId?: string;
}

/**
 * Screening Room composition for Section "04 / 06 — SHOWCASE" (`#showcase`, `data-station="showcase"`).
 * Shares top signature header geometry with Section 05 (`SectionHeader`, `KeyHints`),
 * paired with Barcode Scan `ScanNumeral` ("04"), centered single-line two-color headline,
 * centered 2-line sub, 3D screening monitor stage, 1px timeline, caption row, and Theater `<dialog>`.
 */
export function ShowcaseSection({
  locale,
  inPanorama = false,
  headingId = "showcase-title",
}: ShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const theaterBtnRef = useRef<HTMLButtonElement>(null);
  const uid = useId();

  const chapters: readonly ReelChapter[] = useMemo(
    () =>
      REEL.liveChapter
        ? showcase.chapters
        : showcase.chapters.filter((ch) => ch.type !== "live"),
    [],
  );

  const [state, dispatch] = useReducer(reelReducer, undefined, createInitialReelState);
  const activeIndex = state.activeIndex < chapters.length ? state.activeIndex : 0;
  const activeChapter = chapters[activeIndex] ?? chapters[0]!;

  const player = useReelPlayer({
    sectionRef,
    activeChapter,
    theaterOpen: state.theaterOpen,
  });

  const lab = useLabParams({
    isLiveActive: activeChapter.type === "live",
    isInView: player.isInView,
  });

  // Notify Barcode Scan header to run an extra laser sweep when active chapter changes.
  useEffect(() => {
    if (state.transitionId === 0) return;
    emitShowcaseChapter({ index: activeIndex, id: activeChapter.id });
  }, [activeChapter.id, activeIndex, state.transitionId]);

  const handleSelectChapter = useCallback(
    (index: number) => {
      player.markInteracted();
      dispatch({ type: "GOTO", index, count: chapters.length });
    },
    [chapters.length, player],
  );

  const handleOpenTheater = useCallback(() => {
    if (activeChapter.type === "live") return;
    player.markInteracted();
    player.pauseVideo();
    dispatch({ type: "OPEN_THEATER" });
  }, [activeChapter.type, player]);

  const handleCloseTheater = useCallback(() => {
    dispatch({ type: "CLOSE_THEATER" });
  }, []);

  const handleRestoreFocus = useCallback(() => {
    window.requestAnimationFrame(() => theaterBtnRef.current?.focus());
  }, []);

  const stationIndex = STATIONS.findIndex((s) => s.id === SECTION_IDS.showcase);
  const sectionNumeral =
    stationIndex >= 0
      ? String(stationIndex + 1).padStart(2, "0")
      : (showcase.heroNumber.split("/")[0]?.trim() ?? "");

  const [tok0 = "", tok1 = "", tok2 = ""] = showcase.heroTitle[locale];
  const fullTitle = [tok0, tok1, tok2].filter(Boolean).join(locale === "ja" ? "" : " ");
  const ctrl = showcase.controls;
  const tabPrefix = `${uid}-tab`;
  const panelPrefix = `${uid}-panel`;

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.showcase}
      data-station="showcase"
      className={`section showcase-section ${inPanorama ? "showcase-section-panorama" : ""}`}
      aria-labelledby={headingId}
    >
      <SectionHeader
        index={sectionNumeral}
        label={showcase.heroKicker[locale]}
        kicker={JP_KICKER && locale !== "ja" ? ctrl.hudJpKicker[locale] : null}
        headerRef={headerRef}
        className="showcase-top-stack"
        numeral={
          sectionNumeral ? (
            <ScanNumeral
              numeral={sectionNumeral}
              sectionRef={sectionRef}
              headerRef={headerRef}
              reducedMotion={player.reducedMotion}
            />
          ) : null
        }
        rightSlot={
          <KeyHints
            hints={[
              { kbd: "← →", label: ctrl.hudChapterHint[locale] },
              { kbd: "SPACE", label: ctrl.hudPlayHint[locale] },
            ]}
            touchLabel={ctrl.hudTouchHint[locale]}
            dimmed={player.hasInteracted}
          />
        }
        headline={
          <h2
            id={headingId}
            data-heading-mask
            data-one-line={REEL.headlineOneLine ? "true" : "false"}
            className="display reel-headline relative z-[1]"
            aria-label={fullTitle}
          >
            <span className="reel-headline-pair">
              <span className="line-mask reel-headline-slot">
                <span className="line-inner reel-headline-bone">{tok0}</span>
              </span>
              {tok1 && (
                <span className="line-mask reel-headline-slot">
                  <span className="line-inner reel-headline-crimson">{tok1}</span>
                </span>
              )}
            </span>
            {tok2 && (
              <span className="line-mask reel-headline-slot reel-headline-tail">
                <span className="line-inner reel-headline-bone">{tok2}</span>
              </span>
            )}
          </h2>
        }
        sub={
          <p data-scroll-scrub className="lead scroll-scrub-lead section-lead reel-lead relative z-[1]">
            <ScrollScrubWords text={showcase.heroLead[locale]} locale={locale} />
          </p>
        }
      />

      <div className="wrap showcase-wrap">
        <div className="reel-room-body">
          <ReelStage
            locale={locale}
            activeChapter={activeChapter}
            transitionId={state.transitionId}
            player={player}
            tabIdPrefix={tabPrefix}
            panelIdPrefix={panelPrefix}
            labParams={lab.params}
            onLabChange={lab.updateParam}
            onLabReset={lab.resetParams}
          />

          <div className="reel-bottom-deck">
            <ReelTimeline
              chapters={chapters}
              activeIndex={activeIndex}
              locale={locale}
              panelIdPrefix={panelPrefix}
              tabIdPrefix={tabPrefix}
              currentTime={player.currentTime}
              duration={player.duration}
              reducedMotion={player.reducedMotion}
              lowTier={player.lowTier}
              onSelect={handleSelectChapter}
              bindProgressEl={player.bindProgressEl}
            />

            <ReelCaption
              locale={locale}
              activeChapter={activeChapter}
              activeIndex={activeIndex}
              totalChapters={chapters.length}
              transitionId={state.transitionId}
              lowTier={player.lowTier}
              reducedMotion={player.reducedMotion}
              theaterBtnRef={theaterBtnRef}
              onOpenTheater={handleOpenTheater}
            />
          </div>
        </div>
      </div>

      <TheaterDialog
        open={state.theaterOpen}
        locale={locale}
        chapters={chapters}
        activeIndex={activeIndex}
        lowTier={player.lowTier}
        reducedMotion={player.reducedMotion}
        onSelectChapter={handleSelectChapter}
        onClose={handleCloseTheater}
        onRestoreFocus={handleRestoreFocus}
      />
    </section>
  );
}
