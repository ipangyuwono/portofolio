"use client";

import { useMemo } from "react";
import { type Locale, type Project, work } from "@/content/site";
import type { CoverflowController } from "@/hooks/use-coverflow";
import { toProjectShowcaseItem } from "@/lib/showcase-adapters";
import { SectionHeroHeader } from "../scroll-scrub-text";
import { ShowcaseCoverflow } from "./showcase-coverflow";

interface Props {
  projects: readonly Project[];
  locale: Locale;
  compact?: boolean;
  headingId: string;
  disableMotion: boolean;
  lowTier: boolean;
  controller: CoverflowController;
  cardButtonsRef: React.MutableRefObject<Array<HTMLButtonElement | null>>;
  openingSlug: string | null;
  isDialogOpen: boolean;
  onOpen: (slug: string, trigger?: HTMLButtonElement | null) => void;
}

/**
 * 3D Coverflow strategy view for Section 02 reusing generic ShowcaseCoverflow.
 */
export function CoverflowStage({
  projects,
  locale,
  compact = false,
  headingId,
  disableMotion,
  lowTier,
  controller,
  cardButtonsRef,
  openingSlug,
  isDialogOpen,
  onOpen,
}: Props) {
  const items = useMemo(
    () => projects.map((p, idx) => toProjectShowcaseItem(p, idx)),
    [projects],
  );

  return (
    <div className="wrap">
      <SectionHeroHeader
        id={headingId}
        kicker={work.heroKicker[locale]}
        titleLines={work.heroTitle[locale]}
        lead={work.heroLead[locale]}
        locale={locale}
        className={compact ? "!mb-3 sm:!mb-4" : "!mb-6 sm:!mb-10"}
      />

      <ShowcaseCoverflow
        items={items}
        locale={locale}
        compact={compact}
        carouselLabel={work.coverflowControls.carouselLabel[locale]}
        disableMotion={disableMotion}
        lowTier={lowTier}
        controller={controller}
        cardButtonsRef={cardButtonsRef}
        openingSlug={openingSlug}
        isDialogOpen={isDialogOpen}
        onOpen={onOpen}
      />
    </div>
  );
}