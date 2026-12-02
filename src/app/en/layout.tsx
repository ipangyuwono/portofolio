import type { ReactNode } from "react";

import { SiteDocument } from "@/components/site-document";
import { buildMetadata, viewport as sharedViewport } from "@/lib/seo";

export const metadata = buildMetadata("en");
export const viewport = sharedViewport;

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteDocument locale="en">{children}</SiteDocument>;
}
