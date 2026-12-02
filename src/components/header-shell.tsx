"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { isAudioActive, playClick, toggleAudio } from "@/lib/sound";

import { ArrowUpRight, ToneMute, ToneOn } from "./icons";

export interface HeaderProps {
  homeHref: string;
  homeLabel: string;
  name: string;
  initials: string;
  navLabel: string;
  items: ReadonlyArray<{ id: string; href: string; label: string }>;
  langLabel: string;
  langs: ReadonlyArray<{ code: string; short: string; label: string; href: string; htmlLang: string; current: boolean }>;
  whatsapp: { href: string; label: string };
  menu: { open: string; close: string; openLabel: string; closeLabel: string };
}

export function HeaderShell(props: HeaderProps) {
  const { homeHref, homeLabel, name, initials, navLabel, items, langLabel, langs, whatsapp, menu } = props;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("");
  const [sound, setSound] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSound(isAudioActive());
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const targets = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [items]);

  const close = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) btn.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <header className="site-header" data-scrolled={scrolled} data-open={open} suppressHydrationWarning>
      <div className="wrap flex h-full items-center justify-between gap-6">
        <a href={homeHref} className="flex items-center gap-3" aria-label={`${name} — ${homeLabel}`} onClick={() => close()}>
          <span className="grid h-9 w-9 place-items-center border border-crimson font-display text-xs font-bold tracking-wider text-crimson-hi">
            {initials}
          </span>
        </a>

        {/* Right Action Cluster: Language Switch, Tone Icon Toggle, and Hamburger Menu */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="lang-switch hidden items-center sm:flex" role="group" aria-label={langLabel}>
            {langs.map((l) => (
              <a key={l.code} href={l.href} hrefLang={l.code} lang={l.htmlLang} aria-label={l.label} aria-current={l.current ? "true" : undefined}>
                {l.short}
              </a>
            ))}
          </div>

          {/* Simple Minimal Tone Audio Button (Mute or Unmute) */}
          <button
            type="button"
            onClick={() => {
              const next = toggleAudio();
              setSound(next);
            }}
            className="flex h-9 w-9 items-center justify-center rounded border border-line bg-ink/70 text-mute transition-all hover:border-crimson hover:text-bone hover:shadow-[0_0_10px_rgba(225,29,63,0.3)] cursor-pointer"
            title={sound ? "Mute Audio" : "Enable Audio"}
            aria-label={sound ? "Mute Audio" : "Enable Audio"}
          >
            {sound ? <ToneOn className="h-4 w-4 text-crimson-hi animate-pulse" /> : <ToneMute className="h-4 w-4 text-mute/60" />}
          </button>

          {/* Universal Hamburger Menu Icon Button on the Right */}
          <button
            ref={btn}
            type="button"
            className="menu-btn group cursor-pointer"
            aria-expanded={open}
            aria-controls="mobile-panel"
            aria-label={open ? menu.close : menu.open}
            onClick={() => {
              playClick();
              setOpen((o) => !o);
            }}
          >
            <span className="menu-btn-icon" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {/* Cyber Navigation Panel / Full Drawer */}
      <div id="mobile-panel" className="mobile-panel" hidden={!open}>
        <nav aria-label={navLabel} className="flex flex-col">
          {items.map((i, n) => {
            const chars = Array.from(i.label);
            return (
              <a
                key={i.id}
                href={i.href}
                onClick={() => close()}
                className="menu-link group"
                aria-current={active === i.id ? "true" : undefined}
              >
                <span className="font-mono text-xs sm:text-sm text-crimson-hi mr-3 shrink-0">
                  0{n + 1}
                </span>
                {/* Real intact label for screen reader & SEO */}
                <span className="sr-only">{i.label}</span>
                {/* Visual roll track */}
                <span className="menu-link-roll" aria-hidden="true">
                  {chars.map((char, cIdx) => (
                    <span key={cIdx} className="char-slot">
                      <span className="char-primary">{char === " " ? "\u00A0" : char}</span>
                      <span className="char-clone">{char === " " ? "\u00A0" : char}</span>
                    </span>
                  ))}
                </span>
              </a>
            );
          })}
        </nav>
        <div className="mt-10 flex flex-col gap-6">
          <div className="lang-switch flex items-center gap-1 sm:hidden" role="group" aria-label={langLabel}>
            {langs.map((l) => (
              <a key={l.code} href={l.href} hrefLang={l.code} lang={l.htmlLang} aria-label={l.label} aria-current={l.current ? "true" : undefined}>
                {l.short}
              </a>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}