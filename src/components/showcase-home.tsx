"use client";

import type { Locale } from "@/content/site";
import { ShowcaseSection } from "./showcase/showcase-section";

export function ShowcaseHome({ locale }: { locale: Locale }) {
  return (
    <ShowcaseSection
      locale={locale}
      headingId="showcase-home-title"
      inPanorama
    />
  );
}
