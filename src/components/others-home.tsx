"use client";

import type { Locale } from "@/content/site";
import { OthersSection } from "./others-section";

export function OthersHome({ locale }: { locale: Locale }) {
  const othersHref = locale === "id" ? "/others" : `/${locale}/others`;

  return (
    <OthersSection
      locale={locale}
      headingId="others-home-title"
      detailHref={othersHref}
      inPanorama
    />
  );
}