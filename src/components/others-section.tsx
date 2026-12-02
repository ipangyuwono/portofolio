"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { others, SECTION_IDS, type Locale, type Localized, type OtherSlide } from "@/content/site";
import { useCoverflow } from "@/hooks/use-coverflow";
import { GHOST_NUMERAL, JP_KICKER, SHOWCASE, SHOWCASE_SECTIONS } from "@/lib/showcase-nav";
import { STATIONS } from "@/three/config";
import { ScrollScrubWords } from "./scroll-scrub-text";
import { KeyHints } from "./showcase/key-hints";
import { OthersIndexScrubber } from "./showcase/others-index-scrubber";
import { OthersNeonGhost } from "./showcase/others-neon-ghost";
import { OthersStage } from "./showcase/others-stage";
import { SectionHeader } from "./showcase/section-header";

interface Props {
  locale: Locale;
  slides?: readonly OtherSlide[];
  headingId?: string;
  detailHref?: string;
  inPanorama?: boolean;
}

/**
 * Unified first-screen composition for Section "05 / 06 — LAINNYA" (`#others`):
 * 1. Top-aligned flex column (`min-height: 100svh`, top padding = header + fluid breath)
 * 2. Cropped outline ghost numeral from station config (`GHOST_NUMERAL`)
 * 3. Top HUD strip (left kicker + right data-derived `<N> ARSIP · <M> FRAMES`)
 * 4. Centered headline (single line desktop, 2-span split mobile; bone + crimson gradient)
 * 5. Centered lead paragraph (~56ch)
 * 6. Interactive 1px index scrubber two-way synced with `useCoverflow`
 * 7. Height-driven Coverflow stage filling remaining vertical space (`flex: 1`)
 */
export function OthersSection({
  locale,
  slides = others.slides,
  headingId = "others-title",
  detailHref,
  inPanorama = false,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const markInteracted = useCallback(() => {
    setHasInteracted(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const slugs = useMemo(() => slides.map((s) => s.id), [slides]);
  const marqueeLabels = useMemo(
    () => slides.map((s) => s.shortLabel[locale]),
    [locale, slides],
  );

  const coverflow = useCoverflow({
    slugs,
    enableDeepLink: SHOWCASE.deepLink,
    deepLinkKey: SHOWCASE_SECTIONS.lainnya.deepLinkKey,
  });

  const stationIndex = STATIONS.findIndex((s) => s.id === SECTION_IDS.others);
  const sectionNumeral =
    stationIndex >= 0
      ? String(stationIndex + 1).padStart(2, "0")
      : (others.heroNumber.split("/")[0]?.trim() ?? "");

  const [leadToken = "", ...restTokens] = others.heroTitle[locale];
  const accentText = restTokens.join(locale === "ja" ? "" : " ");
  const fullTitle = [leadToken, accentText].filter(Boolean).join(locale === "ja" ? "" : " ");
  const leadText =
    "heroLead" in others && others.heroLead
      ? (others.heroLead as Localized)[locale]
      : null;
  const ctrl = others.slideControls;

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.others}
      data-station="others"
      className={`section others-section ${inPanorama ? "others-section-panorama" : ""}`}
      aria-labelledby={headingId}
    >
      <SectionHeader
        index={sectionNumeral}
        label={others.heroKicker[locale]}
        kicker={JP_KICKER && locale !== "ja" ? ctrl.hudJpKicker[locale] : null}
        numeral={
          GHOST_NUMERAL && sectionNumeral ? (
            <OthersNeonGhost
              numeral={sectionNumeral}
              sectionRef={sectionRef}
              reducedMotion={reducedMotion}
            />
          ) : null
        }
        rightSlot={
          <KeyHints
            hints={[{ kbd: "← →", label: ctrl.hudBrowseHint[locale] }]}
            touchLabel={ctrl.hudTouchHint[locale]}
            dimmed={hasInteracted}
          />
        }
        headline={
          <div className="others-headline-wrap">
            <svg
              className="others-headline-scribble"
              viewBox="0 0 920 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                className="others-scribble-stroke-main"
                d="M18 128 C 185 78, 360 158, 565 86 C 710 38, 825 96, 902 52"
                stroke="var(--color-crimson)"
                strokeWidth="18"
                strokeLinecap="round"
              />
              <path
                className="others-scribble-stroke-hi"
                d="M36 146 C 245 174, 520 56, 868 118 C 905 125, 895 152, 825 148"
                stroke="var(--color-crimson-hi)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                className="others-scribble-stroke-chalk"
                d="M84 52 C 305 14, 595 142, 838 26"
                stroke="var(--color-bone)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                className="others-scribble-stroke-volt"
                d="M660 24 C 745 16, 832 34, 888 18"
                stroke="var(--color-volt)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>

            <h2
              id={headingId}
              data-heading-mask
              className="display others-headline relative z-[1]"
              aria-label={fullTitle}
            >
              <span className="line-mask others-headline-line">
                <span className="line-inner others-headline-lead">{leadToken}</span>
              </span>
              {accentText && (
                <span className="line-mask others-headline-line">
                  <span className="line-inner others-headline-accent">{accentText}</span>
                </span>
              )}
            </h2>
          </div>
        }
        sub={
          leadText ? (
            <p data-scroll-scrub className="lead scroll-scrub-lead section-lead others-lead">
              <ScrollScrubWords text={leadText} locale={locale} />
            </p>
          ) : null
        }
      />

      <div className="wrap others-wrap">
        <div className="others-top-stack">
          <OthersIndexScrubber
            slides={slides}
            activeIndex={coverflow.activeIndex}
            locale={locale}
            label={ctrl.indexScrubberLabel[locale]}
            reducedMotion={reducedMotion}
            onSelect={(idx) => {
              markInteracted();
              coverflow.goto(idx);
            }}
          />
        </div>

        <OthersStage
          locale={locale}
          slides={slides}
          detailHref={detailHref}
          controller={coverflow}
          marqueeLabels={marqueeLabels}
          onInteract={markInteracted}
        />
      </div>
    </section>
  );
}