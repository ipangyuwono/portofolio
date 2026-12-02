import type { Locale } from "@/content/site";

/**
 * Splits text into word segments according to locale:
 * - ID and EN: split by whitespace.
 * - JA: segmented using Intl.Segmenter('ja', { granularity: 'word' }).
 */
export function splitWords(text: string, locale: Locale): string[] {
  if (locale === "ja") {
    const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
    return Array.from(segmenter.segment(text)).map((s) => s.segment);
  }
  return text.split(" ");
}

/**
 * Renders scroll-scrub target words.
 * Keeps intact text inside an accessible `<span className="sr-only">` for SEO and screen readers.
 * Visual word spans have `aria-hidden="true"`.
 */
export function ScrollScrubWords({
  text,
  locale,
  className = "",
}: {
  text: string;
  locale: Locale;
  className?: string;
}) {
  const words = splitWords(text, locale);
  const isJa = locale === "ja";

  return (
    <span className={`scroll-scrub-wrapper ${className}`}>
      {/* Intact original string for SEO & screen readers */}
      <span className="sr-only">{text}</span>
      {/* Visual scrub spans */}
      <span aria-hidden="true" className="scroll-scrub-target block">
        {words.map((word, idx) => (
          <span
            key={idx}
            className={`scroll-word ${!isJa ? "mr-[0.26em]" : ""}`}
          >
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}

export interface SectionHeroHeaderProps {
  id?: string;
  kicker: string;
  titleLines: readonly string[];
  lead: string;
  locale: Locale;
  className?: string;
  align?: "left" | "center";
}

/**
 * Section Hero Title:
 * - Kicker with section number ("02 / 06", etc.)
 * - Stacked display <h2> (±65% size of Home Hero) with line-mask reveal
 * - Single-line lead paragraph with two-way scroll-driven word scrub
 */
export function SectionHeroHeader({
  id,
  kicker,
  titleLines,
  lead,
  locale,
  className = "",
  align = "left",
}: SectionHeroHeaderProps) {
  const fullTitle = titleLines.join(" ");
  const isCentered = align === "center";

  return (
    <header
      className={`section-hero-header ${
        isCentered ? "section-hero-centered flex flex-col items-center text-center mb-8 sm:mb-10" : "mb-10 sm:mb-14"
      } ${className}`}
    >
      {/* Section Kicker + Number */}
      <div
        className={`mb-4 flex items-center border-b border-line/30 pb-3 ${
          isCentered ? "w-full max-w-md justify-center" : "justify-between"
        }`}
      >
        <p className="kicker flex items-center gap-2.5 !tracking-[0.14em] sm:!tracking-[0.2em]">
          <span className="h-1.5 w-1.5 rounded-full bg-crimson" aria-hidden="true" />
          <span>{kicker}</span>
        </p>
      </div>

      {/* Stacked Display Headline <h2> (±65% scale of Home) */}
      <h2
        id={id}
        data-heading-mask
        className="display section-hero-name"
        aria-label={fullTitle}
      >
        {titleLines.map((line, idx) => (
          <span key={idx} className="line-mask block">
            <span
              className={`line-inner block ${
                idx === 1 ? "l2" : idx === 2 ? "l3" : ""
              }`}
            >
              {line}
            </span>
          </span>
        ))}
      </h2>

      {/* Satu baris lead paragraph with scroll-driven word scrub */}
      <p
        data-scroll-scrub
        className={`lead scroll-scrub-lead mt-6 max-w-2xl ${isCentered ? "mx-auto text-center" : ""}`}
      >
        <ScrollScrubWords text={lead} locale={locale} />
      </p>
    </header>
  );
}