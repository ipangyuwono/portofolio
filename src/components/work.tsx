"use client";

import { SECTION_IDS, work, type Locale } from "@/content/site";
import { ShowcaseStage } from "./showcase/showcase-stage";

export function Work({ locale }: { locale: Locale }) {
  return (
    <section
      id={SECTION_IDS.work}
      data-station="work"
      className="section !pt-20 sm:!pt-24 !pb-10 overflow-x-clip"
      aria-labelledby="work-title"
    >
      <ShowcaseStage locale={locale} projects={work.projects} headingId="work-title" />
    </section>
  );
}
