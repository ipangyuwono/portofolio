"use client";

import type { Locale } from "@/content/site";
import { OthersSection } from "./others-section";

export function Others({ locale }: { locale: Locale }) {
  return <OthersSection locale={locale} headingId="others-title" />;
}