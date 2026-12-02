import type { Metadata, Viewport } from "next";

import { LOCALE_META, LOCALES, meta, profile, type Locale } from "@/content/site";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");

export const viewport: Viewport = {
  themeColor: "#050507",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export function buildMetadata(locale: Locale): Metadata {
  const title = meta.title[locale];
  const description = meta.description[locale];

  const base: Metadata = {
    title,
    description,
    applicationName: profile.name,
    authors: [{ name: profile.name }],
    icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      locale: LOCALE_META[locale].ogLocale,
      siteName: profile.name,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };

  if (!SITE_URL) return base;

  return {
    ...base,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: LOCALE_META[locale].path,
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, LOCALE_META[l].path])),
        "x-default": LOCALE_META.id.path,
      },
    },
    openGraph: {
      ...base.openGraph,
      url: LOCALE_META[locale].path,
    },
  };
}

export function personJsonLd(locale: Locale): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: "Full Stack Developer",
    description: meta.description[locale],
    knowsLanguage: ["id", "en", "ja"],
    ...(SITE_URL ? { url: SITE_URL + LOCALE_META[locale].path } : {}),
    sameAs: profile.socials.map((s) => s.url),
  }).replace(/</g, "\\u003c");
}
