"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { type Locale, type Project, work } from "@/content/site";
import { toProjectShowcaseItem } from "@/lib/showcase-adapters";
import { ArrowUpRight } from "../icons";
import { ProjectGallery } from "./project-gallery";
import { ShardCard } from "./shard-card";

export interface ProjectDialogHandle {
  showModal: () => void;
  close: () => void;
}

interface Props {
  locale: Locale;
  project: Project | null;
  activeIndex: number | null;
  totalProjects: number;
  prevProject: Project | null;
  nextProject: Project | null;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
  onRestoreFocus: () => void;
}

/**
 * Native <dialog> modal displaying the enlarged "Universe Shard" on desktop left
 * and conditional architecture/problem/approach/outcome details + gallery on the right.
 * Mobile uses a full-screen sheet layout with bottom navigation.
 */
export const ProjectDialog = forwardRef<ProjectDialogHandle, Props>(function ProjectDialog(
  {
    locale,
    project,
    activeIndex,
    totalProjects,
    prevProject,
    nextProject,
    onClose,
    onStep,
    onRestoreFocus,
  },
  ref,
) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [enlargedShot, setEnlargedShot] = useState<number | null>(null);

  const ctrl = work.coverflowControls;
  const L = work.labels;

  // Reset zoomed gallery shot whenever project switches or closes.
  useEffect(() => {
    setEnlargedShot(null);
  }, [project?.slug]);

  useImperativeHandle(
    ref,
    () => ({
      showModal: () => {
        const dlg = dialogRef.current;
        if (!dlg) return;
        document.documentElement.classList.add("work-dialog-open");
        if (!dlg.open) dlg.showModal();
        window.requestAnimationFrame(() => closeBtnRef.current?.focus());
      },
      close: () => {
        const dlg = dialogRef.current;
        document.documentElement.classList.remove("work-dialog-open");
        if (dlg?.open) dlg.close();
      },
    }),
    [],
  );

  // Also ensure DOM modal sync when opened declaratively (e.g. deep-link hash on initial load).
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (project && !dlg.open) {
      document.documentElement.classList.add("work-dialog-open");
      dlg.showModal();
      window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (!project && dlg.open) {
      document.documentElement.classList.remove("work-dialog-open");
      dlg.close();
    }
  }, [project]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("work-dialog-open");
    };
  }, []);

  const handleRequestClose = () => {
    setEnlargedShot(null);
    document.documentElement.classList.remove("work-dialog-open");
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
    onRestoreFocus();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
      handleRequestClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (enlargedShot !== null) {
        setEnlargedShot(null);
      } else {
        handleRequestClose();
      }
      return;
    }

    if (e.key === "ArrowLeft" && totalProjects > 1 && enlargedShot === null) {
      e.preventDefault();
      onStep(-1);
    } else if (e.key === "ArrowRight" && totalProjects > 1 && enlargedShot === null) {
      e.preventDefault();
      onStep(1);
    } else if (e.key === "Tab" && panelRef.current) {
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const liveUrl = project?.links?.live;
  const repoUrl = project?.links?.repo;

  return (
    <dialog
      ref={dialogRef}
      className="project-dialog"
      aria-modal="true"
      aria-labelledby={project ? "project-dialog-title" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (enlargedShot !== null) {
          setEnlargedShot(null);
        } else {
          handleRequestClose();
        }
      }}
      onKeyDown={handleKeyDown}
      onClick={handleBackdropClick}
    >
      {project && (
        <div
          ref={panelRef}
          className="project-dialog-panel flex h-full w-full flex-col bg-void text-bone"
          data-accent={project.accent}
        >
          {/* Top HUD header bar */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-7 sm:py-4">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3 font-mono text-xs">
              <span className="shard-cap-dot h-2 w-2 shrink-0 rounded-full" aria-hidden="true" />
              <span className="shard-code-text shrink-0 whitespace-nowrap font-bold tracking-[0.2em]">
                {project.code}
              </span>
              <span className="shrink-0 text-line" aria-hidden="true">//</span>
              <span className="truncate uppercase tracking-widest text-mute">
                {project.category}
              </span>
              <span className="tag !hidden sm:!inline-flex shrink-0 !text-[0.62rem]">
                {project.status}
              </span>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={handleRequestClose}
              aria-label={ctrl.closeDialog[locale]}
              className="shrink-0 whitespace-nowrap border border-line px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-mute transition-colors hover:border-crimson hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt cursor-pointer"
            >
              [ <span className="hidden sm:inline">ESC · </span>{ctrl.closeText[locale]} ]
            </button>
          </header>

          {/* Split Body: Left sticky Shard preview + specs, Right detailed story & screenshots */}
          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Shard card & factual specs */}
              <aside className="lg:col-span-5 lg:sticky lg:top-0 space-y-5">
                <div className="mx-auto max-w-[260px] lg:max-w-[300px]">
                  <ShardCard
                    item={toProjectShowcaseItem(project, activeIndex ?? 0)}
                    index={activeIndex ?? 0}
                    total={totalProjects}
                    locale={locale}
                    pos="0"
                    disableMotion={false}
                    readonly
                  />
                </div>

                {/* Role & Build Year */}
                <div className="border border-line/70 bg-ink/60 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="uppercase tracking-widest text-crimson-hi">{L.role[locale]}</span>
                    <span className="text-mute">{L.year[locale]} · {project.year}</span>
                  </div>
                  <p className="text-sm text-bone font-medium leading-snug">
                    {project.role[locale]}
                  </p>

                  {/* Tech Stack Chips */}
                  <div className="pt-2 border-t border-line/50">
                    <span className="block mb-2 font-mono text-[0.65rem] uppercase tracking-widest text-mute">
                      {L.stack[locale]}
                    </span>
                    <ul className="flex flex-wrap gap-1.5">
                      {project.stack.map((tech) => (
                        <li key={tech} className="chip text-[0.68rem]">
                          {tech}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Conditional Links: rendered ONLY if live or repo exists */}
                  {(liveUrl || repoUrl) && (
                    <div className="pt-3 border-t border-line/50 flex flex-wrap gap-2.5">
                      {liveUrl && (
                        <a
                          href={liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary !py-2 !px-3.5 text-xs font-mono"
                        >
                          <span>{work.links.live[locale]}</span>
                          <ArrowUpRight className="arrow" />
                        </a>
                      )}
                      {repoUrl && (
                        <a
                          href={repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn !py-2 !px-3.5 text-xs font-mono"
                        >
                          <span>{work.links.repo[locale]}</span>
                          <ArrowUpRight className="arrow" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </aside>

              {/* Right Column: Narrative & Clickable Gallery */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h2
                    id="project-dialog-title"
                    className="display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-bone"
                  >
                    {project.title[locale]}
                  </h2>
                  <p className="mt-2 font-mono text-xs sm:text-sm text-crimson-hi">
                    {project.tagline[locale]}
                  </p>
                  <p className="mt-4 text-sm sm:text-base text-bone/90 leading-relaxed">
                    {project.summary[locale]}
                  </p>
                </div>

                {/* Clickable Screenshot Gallery */}
                <ProjectGallery
                  screenshots={project.screenshots}
                  locale={locale}
                  enlargedIndex={enlargedShot}
                  onEnlarge={setEnlargedShot}
                />

                {/* Conditional Masalah / Pendekatan / Hasil sections */}
                {(project.problem?.[locale] || project.approach?.[locale] || project.outcome?.[locale]) && (
                  <div className="space-y-4">
                    {project.problem?.[locale] && (
                      <section className="border border-line/60 bg-ink/50 p-4 space-y-1.5">
                        <h3 className="font-mono text-xs uppercase tracking-widest text-crimson-hi">
                          01 // {L.problem[locale]}
                        </h3>
                        <p className="text-sm text-bone/90 leading-relaxed">
                          {project.problem[locale]}
                        </p>
                      </section>
                    )}

                    {project.approach?.[locale] && (
                      <section className="border border-line/60 bg-ink/50 p-4 space-y-1.5">
                        <h3 className="font-mono text-xs uppercase tracking-widest text-volt">
                          02 // {L.approach[locale]}
                        </h3>
                        <p className="text-sm text-bone/90 leading-relaxed">
                          {project.approach[locale]}
                        </p>
                      </section>
                    )}

                    {project.outcome?.[locale] && (
                      <section className="border border-line/60 bg-ink/50 p-4 space-y-1.5">
                        <h3 className="font-mono text-xs uppercase tracking-widest text-bone">
                          03 // {L.outcome[locale]}
                        </h3>
                        <p className="text-sm text-bone/90 leading-relaxed">
                          {project.outcome[locale]}
                        </p>
                      </section>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Bottom Navigation Bar across Projects */}
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-ink/90 px-5 py-3.5 sm:px-7 font-mono text-xs">
            {totalProjects > 1 && prevProject ? (
              <button
                type="button"
                onClick={() => onStep(-1)}
                className="flex items-center gap-2 border border-line/70 px-3 py-1.5 text-mute hover:border-crimson hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt transition-colors cursor-pointer"
              >
                <span>←</span>
                <span className="hidden sm:inline">{prevProject.code}</span>
              </button>
            ) : (
              <span />
            )}

            <span className="text-mute/80 tracking-widest">
              {activeIndex !== null ? `${activeIndex + 1} / ${totalProjects}` : ""}
            </span>

            {totalProjects > 1 && nextProject ? (
              <button
                type="button"
                onClick={() => onStep(1)}
                className="flex items-center gap-2 border border-line/70 px-3 py-1.5 text-mute hover:border-crimson hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-volt transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline">{nextProject.code}</span>
                <span>→</span>
              </button>
            ) : (
              <span />
            )}
          </footer>
        </div>
      )}
    </dialog>
  );
});