"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { others, type Locale, type OtherSlide } from "@/content/site";
import type { ShowcaseItem } from "@/lib/showcase-nav";
import { ArchiveViewer } from "../archive/archive-viewer";
import { ArrowUpRight } from "../icons";

const DynamicLab = dynamic(
  () => import("../lab/WebLoadLab").then((mod) => mod.WebLoadLab),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[240px] items-center justify-center font-mono text-xs text-mute">
        <span className="animate-pulse">LOADING KINEMATICS LAB...</span>
      </div>
    ),
  },
);

interface Props {
  discipline: OtherSlide;
  item: ShowcaseItem;
  allDisciplines: readonly OtherSlide[];
  locale: Locale;
  titleId: string;
  detailHref?: string;
}

/**
 * Discipline detail content rendered exclusively inside an open ShowcaseDialog:
 *  - Large column (~62% on desktop): ArchiveViewer keyed by slug so frame resets to 1 on switch
 *    and stops autoplay/rAF/Observer cleanly when the dialog closes.
 *  - Info column: eyebrow category, title, summary, competency chips, and conditional
 *    CTA link / spec inspector ("BUKA DETAIL DISIPLIN" / "Buka Halaman Lainnya") only when data exists.
 */
export function DisciplineDetail({
  discipline,
  item,
  allDisciplines,
  locale,
  titleId,
  detailHref,
}: Props) {
  const [showInteractiveSpec] = useState(false);
  const ctrl = others.slideControls;
  const linkedItem = discipline.linkedItemId
    ? others.items.find((entry) => entry.id === discipline.linkedItemId) ?? null
    : null;

  const summary = linkedItem ? linkedItem.summary[locale] : discipline.caption[locale];
  Array.from(
    new Set(discipline.media.map((m) => `${m.place[locale]} (${m.year})`)),
  );

  return (
    <div className="dossier-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
      {/* Viewer Column (~58% desktop / top on mobile) */}
      <div className="order-1 lg:col-span-7 space-y-2.5">
        <div className="dossier-bay-bar flex items-center justify-between gap-2 px-3 py-1.5 border border-line/70 bg-ink/80 font-mono text-[0.65rem] uppercase tracking-[0.16em]" data-accent={discipline.accent}>
          <span className="flex items-center gap-2 text-bone/90">
            <span className="shard-cap-dot h-1.5 w-1.5 rounded-full" aria-hidden="true" />
            <span className="text-line" aria-hidden="true">//</span>
            <span className="shard-code-text font-bold">{item.code}</span>
          </span>
          <span className="text-mute tabular-nums">
            {discipline.media.length} {ctrl.framesUnit[locale]}
          </span>
        </div>

        <div
          className="dialog-shard-slot dossier-viewer-shell"
          data-accent={discipline.accent}
        >
          <ArchiveViewer
            key={discipline.id}
            locale={locale}
            activeDiscipline={discipline}
            allDisciplines={allDisciplines}
          />
        </div>
      </div>

      {/* Tactical Dossier Column (~42% desktop / bottom on mobile) */}
      <div className="order-2 lg:col-span-5 space-y-4">
        {/* Header + Metric Badge */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[0.68rem]">
            <span className="uppercase tracking-[0.18em] text-crimson-hi font-bold">
              {item.eyebrow}
            </span>
            {discipline.metric && (
              <span className="dossier-metric-pill" data-accent={discipline.accent}>
                {discipline.metric}
              </span>
            )}
          </div>

          <h2
            id={titleId}
            className="display text-2xl sm:text-[1.85rem] font-extrabold leading-[1.12] tracking-tight text-bone"
          >
            {discipline.title[locale]}
          </h2>
        </div>

        {/* Executive Brief */}
        <div className="dossier-brief-box" data-accent={discipline.accent}>
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-mute mb-1.5">
            {ctrl.dossierBriefLabel[locale]}
          </p>
          <p className="text-xs sm:text-sm text-bone/90 leading-relaxed">
            {summary}
          </p>
        </div>

        {/* Indexed Competencies Matrix (when linkedItem has chips) */}
        {linkedItem && linkedItem.chips.length > 0 && (
          <div className="space-y-2">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-mute">
              {ctrl.dossierSpecsLabel[locale]}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {linkedItem.chips.map((chip, idx) => (
                <li
                  key={chip}
                  className="dossier-spec-cell flex items-center gap-2.5 border border-line/70 bg-ink/60 px-3 py-2 font-mono text-[0.7rem] text-bone/90"
                  data-accent={discipline.accent}
                >
                  <span className="text-crimson-hi/80 text-[0.6rem] font-bold">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="truncate">{chip.trim()}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Preserve full-archive link when opened from Home */}
        {detailHref && (
          <a
            href={detailHref}
            className="btn btn-primary w-full justify-between !py-2.5 !px-4 font-mono text-xs uppercase tracking-wider"
          >
            <span>{ctrl.exploreCta[locale]}</span>
            <ArrowUpRight className="arrow" />
          </a>
        )}
      </div>

      {discipline.id === "physics_lab" && showInteractiveSpec && (
        <div className="order-3 lg:col-span-12 border border-line/80 bg-void/90 p-3 sm:p-5">
          <DynamicLab locale={locale} />
        </div>
      )}
    </div>
  );
}