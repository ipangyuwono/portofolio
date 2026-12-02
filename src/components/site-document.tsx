import type { ReactNode } from "react";

import { LOCALE_META, ui, type Locale } from "@/content/site";
import { personJsonLd } from "@/lib/seo";

import "@/app/globals.css";

import { AnchorScroll } from "./anchor-scroll";
import { CommandPalette } from "./command-palette";
import { CyberCursor } from "./cyber-cursor";
import { InteractiveEffects } from "./interactive-effects";
import { IntroPreloader } from "./intro-preloader";
import { PageTransition } from "./page-transition";
import { Reveal } from "./reveal";
import { ScrollProgress } from "./scroll-progress";
import { SpacetimeMesh } from "./spacetime-mesh";
import { StationRadar } from "./station-radar";
import { WeaveBackdrop } from "./weave-backdrop";

/** Shared <html>/<body> shell. Each locale route group renders it with its own `lang`. */
export function SiteDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={LOCALE_META[locale].htmlLang} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: personJsonLd(locale) }}
        />
        <IntroPreloader locale={locale} />
        <ScrollProgress />
        <a
          href="#main"
          className="fixed left-4 top-4 z-[60] -translate-y-24 bg-bone px-4 py-2 font-mono text-xs uppercase tracking-widest text-void focus:translate-y-0"
        >
          {ui.skip[locale]}
        </a>
        <WeaveBackdrop />
        <SpacetimeMesh />
        <CyberCursor />
        <StationRadar locale={locale} />
        <InteractiveEffects />
        <PageTransition locale={locale} />
        <AnchorScroll />
        <Reveal />
        <CommandPalette locale={locale} />
        {children}
      </body>
    </html>
  );
}