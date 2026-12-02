import type { ReactNode } from "react";

import { SiteDocument } from "@/components/site-document";
import { buildMetadata, viewport as sharedViewport } from "@/lib/seo";

import "./ja-font.css";

export const metadata = buildMetadata("ja");
export const viewport = sharedViewport;

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteDocument locale="ja">{children}</SiteDocument>;
}