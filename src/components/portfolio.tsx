import type { Locale } from "@/content/site";
import { contact, SECTION_IDS } from "@/content/site";

import { AboutHome } from "./about-home";
import { Footer } from "./footer";
import { Header } from "./header";
import { Hero } from "./hero";
import { HorizontalPanorama } from "./horizontal-panorama";
import { ArrowUpRight } from "./icons";
import { SectionHeroHeader } from "./scroll-scrub-text";

function ContactBridge({ locale }: { locale: Locale }) {
  const contactHref = locale === "id" ? "/contact" : `/${locale}/contact`;
  const sub = {
    id: "Diskusi proyek, arsitektur sistem, atau peluang kerja sama.",
    en: "Project discussions, system architecture, or full-time opportunities.",
    ja: "プロジェクトのご相談、システム設計、協働の機会について。",
  };
  const cta = {
    id: "Buka Halaman Kontak",
    en: "Go to Contact Page",
    ja: "お問い合わせページへ",
  };

  return (
    <section id={SECTION_IDS.contact} data-station="contact" className="section" aria-labelledby="contact-bridge-title">
      <div className="wrap">
        <SectionHeroHeader
          id="contact-bridge-title"
          kicker={contact.heroKicker[locale]}
          titleLines={contact.heroTitle[locale]}
          lead={contact.heroLead[locale]}
          locale={locale}
        />
      </div>
    </section>
  );
}

/** The lean, modular home portal. */
export function Portfolio({ locale }: { locale: Locale }) {
  return (
    <>
      <Header locale={locale} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero locale={locale} />
        <AboutHome locale={locale} />
        <HorizontalPanorama locale={locale} />
        <ContactBridge locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}