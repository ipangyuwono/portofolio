import type { OtherSlide, Project } from "@/content/site";
import { SHOWCASE_SECTIONS, type ShowcaseItem } from "./showcase-nav";

const FALLBACK_ARCHIVE_COVER = {
  id: "archive-placeholder",
  src: "/archive/placeholder.svg",
  width: 600,
  height: 800,
  placeholder: true,
  focal: "center",
  alt: {
    id: "Sampul placeholder disiplin non-rekayasa",
    en: "Duotone placeholder discipline shard cover",
    ja: "非エンジニアリング領域のプレースホルダー表紙",
  },
} as const;

/**
 * Adapts a Section 05 non-IT discipline (`OtherSlide`) into a domain-agnostic `ShowcaseItem`.
 * Preserves honest counts (`N FRAMES`), omits unconfigured years, and falls back to placeholder SVG when empty.
 */
export function toShowcaseItem(discipline: OtherSlide, index: number): ShowcaseItem {
  const prefix = SHOWCASE_SECTIONS.lainnya.codePrefix;
  const code = `${prefix}-${String(index + 1).padStart(2, "0")}`;
  const mediaSource = discipline.cover ?? discipline.media[0];
  const frameCount = discipline.media.length;
  const metaParts = [`${frameCount} FRAMES`];
  if (discipline.year) {
    metaParts.push(discipline.year);
  }

  return {
    slug: discipline.id,
    code,
    accent: discipline.accent,
    cover: mediaSource
      ? {
          id: mediaSource.id,
          src: mediaSource.src,
          width: mediaSource.width,
          height: mediaSource.height,
          placeholder: mediaSource.placeholder,
          focal: mediaSource.focal,
          alt: mediaSource.alt,
        }
      : FALLBACK_ARCHIVE_COVER,
    eyebrow: discipline.category,
    title: discipline.title,
    tagline: discipline.caption,
    meta: metaParts.join(" · "),
    placeholder: mediaSource ? mediaSource.placeholder : true,
  };
}

/**
 * Adapts a Section 02 engineering project (`Project`) into a domain-agnostic `ShowcaseItem`
 * so the Coverflow stage & cards stay reusable without duplication.
 */
export function toProjectShowcaseItem(project: Project, index: number): ShowcaseItem {
  const prefix = SHOWCASE_SECTIONS.karya.codePrefix;
  const code = project.code || `${prefix}-${String(index + 1).padStart(2, "0")}`;
  const shortStack = project.stack.slice(0, 2).join(" · ");
  return {
    slug: project.slug,
    code,
    accent: project.accent,
    cover: {
      id: project.cover.id,
      src: project.cover.src,
      width: project.cover.width,
      height: project.cover.height,
      placeholder: project.cover.placeholder,
      focal: project.cover.focal,
      alt: project.cover.alt,
    },
    eyebrow: project.category,
    title: project.title,
    tagline: project.tagline,
    meta: shortStack ? `BUILD ${project.year} · ${shortStack}` : `BUILD ${project.year}`,
    placeholder: project.placeholder || project.cover.placeholder,
  };
}