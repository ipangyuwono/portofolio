"use client";

import { about, SECTION_IDS, type Locale } from "@/content/site";
import { ArrowUpRight } from "./icons";
import { SectionHeroHeader } from "./scroll-scrub-text";

export function AboutHome({ locale }: { locale: Locale }) {
  const aboutHref = locale === "id" ? "/about" : `/${locale}/about`;

  return (
    <section id={SECTION_IDS.about} data-station="about" className="section" aria-labelledby="about-home-title">
      <div className="wrap">
        <SectionHeroHeader
          id="about-home-title"
          kicker={about.heroKicker[locale]}
          titleLines={about.heroTitle[locale]}
          lead={about.heroLead[locale]}
          locale={locale}
        />

        {/* 3 Pillars List on Home */}
        <div className="grid gap-px border border-line bg-line md:grid-cols-3" data-reveal="stagger">
          {about.expertise.map((e, i) => (
            <a
              key={e.id}
              href={aboutHref}
              className="group flex flex-col justify-between gap-6 bg-void/80 p-7 backdrop-blur-sm transition-colors duration-500 hover:bg-ink/90 md:p-9 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-widest text-crimson-hi font-bold">0{i + 1}</span>
                  <ArrowUpRight className="arrow text-mute group-hover:text-crimson-hi group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
                <h3 className="font-display text-2xl font-semibold tracking-tight text-bone group-hover:text-crimson-hi transition-colors">
                  {e.title[locale]}
                </h3>
                <p className="muted text-sm leading-relaxed">{e.description[locale]}</p>
              </div>

              <div className="pt-4 border-t border-line/40 flex items-center justify-between font-mono text-xs text-mute group-hover:text-bone transition-colors">
                <span className="text-[0.68rem] uppercase tracking-wider text-crimson-hi">[ BUKA PROFIL // VIEW SPECS ]</span>
                <span className="text-volt">→</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}