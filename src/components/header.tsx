import { LOCALE_META, LOCALES, profile, ui, whatsappUrl, type Locale } from "@/content/site";

import { HeaderShell } from "./header-shell";

/** Server wrapper: resolves all copy for one locale so the client bundle never ships the other two. */
export function Header({ locale }: { locale: Locale }) {
  const base = locale === "id" ? "" : `/${locale}`;

  const navItems = [
    { id: "about", href: `${base}/about`, label: ui.nav.about[locale] },
    { id: "work", href: `${base}/work`, label: ui.nav.work[locale] },
    { id: "showcase", href: `${base}/showcase`, label: ui.nav.showcase[locale] },
    { id: "others", href: `${base}/others`, label: ui.nav.others[locale] },
    { id: "contact", href: `${base}/contact`, label: ui.nav.contact[locale] },
  ];

  return (
    <HeaderShell
      homeHref={`${base}/`}
      homeLabel={ui.nav.home[locale]}
      name={profile.name}
      initials={profile.initials}
      navLabel={ui.nav.primary[locale]}
      items={navItems}
      langLabel={ui.nav.language[locale]}
      langs={LOCALES.map((l) => ({
        code: l,
        short: LOCALE_META[l].short,
        label: LOCALE_META[l].label,
        href: LOCALE_META[l].path,
        htmlLang: LOCALE_META[l].htmlLang,
        current: l === locale,
      }))}
      whatsapp={{ href: whatsappUrl(locale), label: ui.nav.whatsapp[locale] }}
      menu={{
        open: ui.nav.openMenu[locale],
        close: ui.nav.closeMenu[locale],
        openLabel: ui.nav.menuLabel[locale],
        closeLabel: ui.nav.closeLabel[locale],
      }}
    />
  );
}