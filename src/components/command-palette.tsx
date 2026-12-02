"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { LOCALE_META, LOCALES, profile, SECTION_IDS, ui, whatsappUrl, type Locale } from "@/content/site";
import { isAudioActive, playBlip, playClick, playSuccess, playWarp, toggleAudio } from "@/lib/sound";

interface CommandItem {
  id: string;
  category: string;
  label: string;
  badge?: string;
  shortcut?: string;
  run: () => void;
}

export function CommandPalette({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [overclockOn, setOverclockOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync sound & overclock states
  useEffect(() => {
    setSoundOn(isAudioActive());
    setOverclockOn(document.documentElement.dataset.overclock === "true");
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setSelectedIndex(0);
  }, []);

  // Keyboard shortcut listener: Cmd/Ctrl + K & Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          if (!prev) playClick();
          return !prev;
        });
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const copyToClipboard = useCallback(async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      playSuccess();
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* ignore */
    }
  }, []);

  const items: CommandItem[] = useMemo(() => {
    const navTo = (id: string) => {
      close();
      const fn = (window as unknown as { __startSectionTransition?: (id: string) => void }).__startSectionTransition;
      if (fn) fn(id);
      else window.location.hash = id;
    };

    const list: CommandItem[] = [
      // Navigation
      {
        id: "nav-top",
        category: "Navigation",
        label: `${ui.nav.home[locale]} / Hero`,
        badge: "#top",
        run: () => {
          close();
          window.location.hash = SECTION_IDS.hero;
          const el = document.getElementById(SECTION_IDS.hero);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        },
      },
      {
        id: "nav-about",
        category: "Navigation",
        label: `${ui.nav.about[locale]} — Philosophy & Expertise`,
        badge: "#about",
        run: () => navTo(SECTION_IDS.about),
      },
      {
        id: "nav-work",
        category: "Navigation",
        label: `${ui.nav.work[locale]} — Selected Case Studies`,
        badge: "#work",
        run: () => navTo(SECTION_IDS.work),
      },
      {
        id: "nav-showcase",
        category: "Navigation",
        label: `${ui.nav.showcase[locale]} — Interactive 3D Video Monitor`,
        badge: "#showcase",
        run: () => navTo(SECTION_IDS.showcase),
      },
      {
        id: "nav-others",
        category: "Navigation",
        label: `${ui.nav.others[locale]} — Physics Lab & Extended Experiments`,
        badge: "#others",
        run: () => navTo("others"),
      },
      {
        id: "nav-contact",
        category: "Navigation",
        label: `${ui.nav.contact[locale]} — Get In Touch`,
        badge: "#contact",
        run: () => navTo(SECTION_IDS.contact),
      },

      // System & Special Toggles
      {
        id: "toggle-hyperdrive",
        category: "System Easter Egg",
        label: overclockOn ? "Disengage Hyperdrive / Normal Matrix" : "Engage Hyperdrive / Matrix Overclock (3x Speed)",
        badge: overclockOn ? "ACTIVE" : "OFF",
        shortcut: "⚡",
        run: () => {
          const fn = (window as unknown as { __toggleHyperdrive?: () => boolean }).__toggleHyperdrive;
          if (fn) {
            const next = fn();
            setOverclockOn(next);
            playWarp();
          }
          close();
        },
      },
      {
        id: "toggle-audio",
        category: "System Audio",
        label: soundOn ? "Mute Sci-Fi Audio Synthesizer" : "Activate Sci-Fi Audio Synthesizer (Zero-Asset)",
        badge: soundOn ? "ACTIVE" : "MUTED",
        shortcut: "SFX",
        run: () => {
          const next = toggleAudio();
          setSoundOn(next);
        },
      },

      // Contact & Quick Actions
      {
        id: "copy-whatsapp",
        category: "Quick Actions",
        label: "Copy WhatsApp Number",
        badge: profile.whatsapp.display,
        run: () => copyToClipboard(profile.whatsapp.local, "WhatsApp Number"),
      },
      {
        id: "open-whatsapp",
        category: "Quick Actions",
        label: "Chat via WhatsApp Web",
        badge: "Direct Link",
        run: () => {
          close();
          window.open(whatsappUrl(locale), "_blank", "noopener,noreferrer");
        },
      },

      // Languages
      ...LOCALES.map((l) => ({
        id: `lang-${l}`,
        category: "Language",
        label: `Switch Language: ${LOCALE_META[l].label}`,
        badge: LOCALE_META[l].short,
        run: () => {
          close();
          window.location.href = LOCALE_META[l].path;
        },
      })),

      // Socials
      ...profile.socials.map((s) => ({
        id: `social-${s.id}`,
        category: "Social Network",
        label: `Open ${s.label} Profile`,
        badge: "External",
        run: () => {
          close();
          window.open(s.url, "_blank", "noopener,noreferrer");
        },
      })),
    ];

    return list;
  }, [locale, close, overclockOn, soundOn, copyToClipboard]);

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter((i) => i.label.toLowerCase().includes(q) || i.category.toLowerCase().includes(q) || (i.badge && i.badge.toLowerCase().includes(q)));
  }, [items, query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => {
        const next = prev < filtered.length - 1 ? prev + 1 : 0;
        playBlip(1100);
        return next;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => {
        const next = prev > 0 ? prev - 1 : filtered.length - 1;
        playBlip(900);
        return next;
      });
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[selectedIndex];
      if (item) {
        playClick();
        item.run();
      }
    }
  };

  return (
    <>
      {/* Floating HUD Trigger Pill */}
      <button
        type="button"
        onClick={() => {
          playClick();
          setOpen(true);
        }}
        className="fixed bottom-5 right-5 z-[55] hidden sm:flex items-center gap-2.5 rounded-full border border-line bg-void/85 px-3.5 py-1.5 font-mono text-[0.7rem] uppercase tracking-wider text-mute backdrop-blur-md transition-all hover:border-crimson hover:text-bone hover:shadow-[0_0_16px_rgba(225,29,63,0.35)]"
        aria-label="Open Command Palette (Cmd + K)"
      >
        <span className={`h-1.5 w-1.5 rounded-full ${overclockOn ? "bg-volt animate-ping" : "bg-crimson"}`} />
        <span>CMD</span>
        <kbd className="rounded border border-line/60 bg-ink/80 px-1 py-0.5 text-[0.62rem] text-bone">⌘K</kbd>
      </button>

      {/* Modal Dialog */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[75] flex items-start justify-center bg-void/80 px-4 pt-[13vh] backdrop-blur-md animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="panel relative w-full max-w-xl overflow-hidden border border-line/80 p-0 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.95),0_0_40px_rgba(225,29,63,0.22)]">
            {/* Header / Input */}
            <div className="flex items-center gap-3 border-b border-line/50 px-4 py-3.5">
              <span className="font-mono text-xs text-crimson-hi">❯_</span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Type a command or jump to section..."
                className="w-full bg-transparent font-mono text-sm text-bone placeholder:text-mute/60 focus:outline-none"
              />
              {copied && <span className="tag !bg-crimson/20 !border-crimson !text-bone text-[0.65rem] animate-pulse">COPIED!</span>}
              <kbd className="rounded border border-line/60 bg-ink/80 px-1.5 py-0.5 font-mono text-[0.62rem] text-mute">ESC</kbd>
            </div>

            {/* Command List */}
            <div className="max-h-[55vh] overflow-y-auto p-2 font-mono text-xs">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-mute">No command found for &quot;{query}&quot;</div>
              ) : (
                filtered.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        item.run();
                      }}
                      onPointerEnter={() => {
                        setSelectedIndex(idx);
                        playBlip(1000);
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                        isSelected ? "bg-crimson/20 text-bone border-l-2 border-crimson" : "text-mute hover:text-bone"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span className="text-[0.65rem] uppercase tracking-wider text-mute/70">[{item.category}]</span>
                        <span className="truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.shortcut && <span className="text-volt">{item.shortcut}</span>}
                        {item.badge && <span className="chip !text-[0.65rem] !py-0.5 !px-2">{item.badge}</span>}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Telemetry */}
            <div className="flex items-center justify-between border-t border-line/40 bg-ink/40 px-4 py-2 font-mono text-[0.65rem] text-mute">
              <span>↑↓ NAVIGATE • ↵ SELECT</span>
              <span className="text-volt">{overclockOn ? "STATUS: OVERCLOCKED (120 FPS)" : "STATUS: NOMINAL"}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}