"use client";

import { about, SECTION_IDS, ui, type Locale } from "@/content/site";
import { playClick } from "@/lib/sound";
import { Download } from "./icons";
import { SectionHeroHeader } from "./scroll-scrub-text";

export function About({ locale }: { locale: Locale }) {
  return (
    <section id={SECTION_IDS.about} data-station="about" className="section" aria-labelledby="about-title">
      <div className="wrap">
        <SectionHeroHeader
          id="about-title"
          kicker={about.heroKicker[locale]}
          titleLines={about.heroTitle[locale]}
          lead={about.heroLead[locale]}
          locale={locale}
        />

        <div className="scrim space-y-5 max-w-3xl mb-14" data-reveal>
          {about.paragraphs[locale].map((p, i) => (
            <p key={i} className={i === 0 ? "lead" : "muted"}>
              {p}
            </p>
          ))}
        </div>

        {/* 3 Bento Grid Cards */}
        <ul className="mt-20 grid gap-px border border-line bg-line md:grid-cols-3" data-reveal="stagger">
          {about.expertise.map((e, i) => (
            <li
              key={e.id}
              className="group flex flex-col gap-5 bg-void/80 p-7 backdrop-blur-sm transition-colors duration-500 hover:bg-ink/90 md:p-9"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-widest text-crimson-hi">0{i + 1}</span>
                <span
                  className="h-px w-8 bg-line transition-all duration-500 group-hover:w-14 group-hover:bg-crimson group-hover:shadow-[0_0_8px_var(--color-crimson)]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-2xl font-semibold tracking-tight" data-scramble>
                {e.title[locale]}
              </h3>
              <p className="muted">{e.description[locale]}</p>

              {e.chips && (
                <div className="mt-auto pt-3">
                  {e.chipsLabel && (
                    <p className="mb-3 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-mute">
                      {e.chipsLabel[locale]}
                    </p>
                  )}
                  <ul className="flex flex-wrap gap-2">
                    {e.chips.map((c) => (
                      <li
                        key={c}
                        className="chip transition-all duration-300 hover:border-crimson hover:text-bone hover:shadow-[0_0_8px_rgba(225,29,63,0.2)]"
                      >
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {"placeholderNote" in e && (e as { placeholderNote?: { [k: string]: string } }).placeholderNote && (
                <p className="mt-auto flex flex-wrap items-start gap-2 border border-dashed border-crimson/50 p-3 text-sm text-mute">
                  <span className="tag">{ui.placeholder[locale]}</span>
                  <span>{(e as { placeholderNote?: { [k: string]: string } }).placeholderNote?.[locale]}</span>
                </p>
              )}
            </li>
          ))}
        </ul>

        {/* HUD Terminal Track Record Timeline Block */}
        <div className="mt-16 rounded border border-line bg-void/80 p-6 md:p-8 backdrop-blur-sm" data-reveal>
          <div className="flex flex-col gap-4 border-b border-line/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-volt animate-ping" aria-hidden="true" />
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-crimson-hi">
                  // {about.timelineKicker[locale]}
                </span>
                <h3 className="display text-xl sm:text-2xl text-bone mt-0.5">
                  {about.timelineTitle[locale]}
                </h3>
              </div>
            </div>

            {/* DOWNLOAD CV Button */}
            <a
              href="/cv-irfan-adi-yuwono.pdf"
              download="CV-Irfan-Adi-Yuwono.pdf"
              onClick={() => playClick()}
              className="btn border-line/60 hover:border-crimson hover:text-bone text-mute font-mono text-xs uppercase tracking-wider flex items-center gap-2 self-start sm:self-auto transition-colors"
              aria-label="Download CV Irfan Adi Yuwono PDF"
            >
              <Download className="h-3.5 w-3.5 text-crimson-hi" />
            </a>
          </div>

          {/* Timeline Items Grid */}
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {about.timeline.map((item, idx) => (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between rounded border border-line/50 bg-ink/50 p-5 transition-all duration-300 hover:border-crimson/60 hover:bg-ink/80"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between font-mono text-xs">
                    <span className="text-volt font-semibold">0{idx + 1} // {item.period[locale]}</span>
                    <span className="tag text-[0.6rem] !py-0.5">{item.badge}</span>
                  </div>
                  <h4 className="font-display text-lg font-semibold text-bone group-hover:text-crimson-hi transition-colors">
                    {item.role[locale]}
                  </h4>
                  <p className="mt-1 font-mono text-xs text-crimson-hi">
                    {item.institution[locale]}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-mute">
                    {item.description[locale]}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-line/30 flex items-center justify-between text-[0.62rem] font-mono text-mute">
                  <span>STATUS: VERIFIED</span>
                  <span className="text-volt">● ACTIVE</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}