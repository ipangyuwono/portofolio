"use client";

import { SECTION_IDS, work, type Locale } from "@/content/site";
import { ShowcaseStage } from "./showcase/showcase-stage";

export function WorkHome({ locale }: { locale: Locale }) {
  return (
    <section
      id={SECTION_IDS.work}
      data-station="work"
      className="section !pt-16 sm:!pt-20 !pb-3 overflow-x-clip"
      aria-labelledby="work-home-title"
    >
      <ShowcaseStage
        locale={locale}
        projects={work.projects}
        headingId="work-home-title"
        compact
      />
    </section>
  );
}
