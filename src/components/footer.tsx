"use client";

import { useEffect, useRef, useState } from "react";
import { footer, profile, whatsappUrl, type Locale } from "@/content/site";
import { playClick } from "@/lib/sound";
import { ArrowUp, ArrowUpRight } from "./icons";
import { LiveTelemetry } from "./live-telemetry";
import { splitWords } from "./scroll-scrub-text";

function FooterClock() {
  const [time, setTime] = useState("--:--");

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const update = () => {
      if (document.hidden) return;
      setTime(formatter.format(new Date()));
    };

    update();

    let timer: number;
    const scheduleNext = () => {
      const now = new Date();
      const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
      timer = window.setTimeout(() => {
        update();
        scheduleNext();
      }, msUntilNextMinute);
    };
    scheduleNext();

    const onVisibilityChange = () => {
      if (!document.hidden) update();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-mute" aria-label="Jakarta Local Time">
      <span className="font-semibold text-crimson-hi tracking-wider">WIB</span>
      <span className="inline-block w-[3.2rem] text-left text-bone font-medium">{time}</span>
    </div>
  );
}


function WebNodeSeparator() {
  return (
    <span className="footer-marquee-separator-wrap" aria-hidden="true">
      <svg
        viewBox="0 0 16 16"
        className="footer-marquee-separator"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="8" cy="8" r="2.5" fill="var(--color-crimson)" />
        <path
          d="M8 1v3M8 12v3M1 8h3M12 8h3M3.05 3.05l2.12 2.12M10.83 10.83l2.12 2.12M3.05 12.95l2.12-2.12M10.83 5.17l2.12-2.12"
          stroke="var(--color-crimson)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function renderMarqueeWords(text: string, locale: Locale, startIndex: number = 0) {
  const words = text.includes(" ") ? text.trim().split(/\s+/) : splitWords(text, locale);
  const isSpacingNeeded = text.includes(" ") || locale !== "ja";
  return {
    node: (
      <>
        {words.map((word, i) => {
          const isOutline = (startIndex + i) % 2 === 1;
          return (
            <span
              key={i}
              className={isOutline ? "footer-marquee-outline" : "footer-marquee-solid"}
            >
              {word}
              {isSpacingNeeded && i < words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </>
    ),
    count: words.length,
  };
}

function FooterMarquee({ locale }: { locale: Locale }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setActive(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries[0]?.isIntersecting ?? false;
        setActive(isIntersecting);
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Single row: current locale CTA phrase repeated with alternating cadence
  const resultA = renderMarqueeWords(footer.ctaHeading[locale], locale, 0);
  const resultB = renderMarqueeWords(footer.ctaHeading[locale], locale, resultA.count);

  const contentBlock = (
    <div className="footer-marquee-content">
      {resultA.node}
      <WebNodeSeparator />
      {resultB.node}
      <WebNodeSeparator />
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="footer-marquee-container select-none pointer-events-auto"
      data-active={active ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="footer-marquee-row footer-marquee-single">
        <div className="footer-marquee-track">
          {contentBlock}
          <div className="footer-marquee-content footer-marquee-duplicate" aria-hidden="true">
            {resultA.node}
            <WebNodeSeparator />
            {resultB.node}
            <WebNodeSeparator />
          </div>
        </div>
      </div>
    </div>
  );
}

/* TODO: Unify hero-name and footer-wordmark under a shared display name utility once hero can be refactored */
function FooterWordmark() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const el = containerRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="footer-wordmark-container select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Desktop (>=md): One single line spanning container width, bottom ~18-22% cropped by overflow:hidden */}
      <div className="footer-wordmark-desktop-wrapper">
        <div className="footer-wordmark-desktop" data-visible={visible}>
          <span className="wordmark-crimson">アディユウォノ</span>
        </div>
      </div>

      {/* Mobile (<md): Three stacked lines with hero's stepped indent, NOT cropped */}
      <div className="footer-wordmark-mobile" data-visible={visible}>
        <span className="block">アディユウォノ</span>
      </div>
    </div>
  );
}

export function Footer({ locale }: { locale: Locale }) {
  const year = process.env.NEXT_PUBLIC_BUILD_YEAR ?? "";

  return (
    <footer className="footer relative mt-20 pt-16 pb-0 overflow-hidden" aria-label="Site Footer">
      <div className="wrap scrim">


        {/* 2. Marquee (2 rows) */}
        <FooterMarquee locale={locale} />

        {/* 2. Link Rail */}
        <nav aria-label="Footer link rail" className="py-6 border-y border-line/30">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-xs uppercase tracking-[0.12em]">
            <li>
              <a
                href={whatsappUrl(locale)}
                target="_blank"
                rel="noopener noreferrer"
                className="link-line min-h-[40px] inline-flex items-center"
              >
                WhatsApp
                <ArrowUpRight className="arrow" />
              </a>
            </li>

            <li>
              <a
                href={`mailto:${profile.email}`}
                onClick={() => playClick()}
                className="link-line min-h-[40px] inline-flex items-center"
                aria-label={`Email: ${profile.email}`}
              >
                Email
                <ArrowUpRight className="arrow" />
              </a>
            </li>

            {profile.socials.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer me"
                  className="link-line min-h-[40px] inline-flex items-center"
                >
                  {s.label}
                  <ArrowUpRight className="arrow" />
                </a>
              </li>
            ))}

            <li className="sm:ml-auto">
              <a
                href="#top"
                className="link-line min-h-[40px] inline-flex items-center text-bone font-semibold"
                aria-label={footer.backToTop[locale]}
              >
                {footer.backToTop[locale]}
                <ArrowUp className="arrow" />
              </a>
            </li>
          </ul>
        </nav>

        {/* 3. Status Bar */}
        <div className="pt-6 pb-4">
          <LiveTelemetry />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 font-mono text-[0.7rem] tracking-wide text-mute">
            <FooterClock />
            <p>© {year} Adiyuw. {footer.rights[locale]}</p>
          </div>
        </div>

        {/* 4. Giant Cropped Wordmark */}
        <FooterWordmark />
      </div>
    </footer>
  );
}