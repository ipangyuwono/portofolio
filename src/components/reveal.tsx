"use client";

import { useEffect } from "react";

/**
 * Scroll reveals & two-way scrubs:
 * 1. Horizontal panorama: Pinned horizontal glide driven by vertical scroll.
 * 2. Heading line masks: [data-heading-mask] .line-inner (two-way scrub per line).
 * 3. Lead paragraph words: [data-scroll-scrub] .scroll-word (two-way scrub: 0.2 -> 1.0).
 * 4. Element reveals: [data-reveal].
 */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    void import("@/lib/gsap").then(({ gsap, ScrollTrigger }) => {
      if (cancelled) return;
      document.documentElement.dataset.js = "true";

      ctx = gsap.context(() => {
        // ── 0. Horizontal Panorama (Vertical scroll drives horizontal traversal) ──
        const panorama = document.querySelector<HTMLElement>("[data-horizontal-panorama]");
        const track = document.querySelector<HTMLElement>("[data-horizontal-track]");
        const progressBar = document.querySelector<HTMLElement>("[data-horizontal-progress]");
        const segs = document.querySelectorAll<HTMLElement>("[data-seg]");

        let horizontalTween: gsap.core.Tween | undefined;

        if (panorama && track) {
          const slides = track.querySelectorAll<HTMLElement>(".horizontal-slide");
          const totalSlides = slides.length;
          const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth);

          horizontalTween = gsap.to(track, {
            x: () => -getDistance(),
            ease: "none",
            scrollTrigger: {
              trigger: panorama,
              pin: true,
              scrub: 1,
              start: "top top",
              end: () => `+=${getDistance()}`,
              invalidateOnRefresh: true,
              anticipatePin: 1,
              onUpdate: (self) => {
                const p = self.progress;
                if (progressBar) {
                  gsap.set(progressBar, { scaleX: p, transformOrigin: "left center" });
                }
                const activeIdx = Math.min(Math.floor(p * totalSlides + 0.1), totalSlides - 1);
                segs.forEach((seg, idx) => {
                  if (idx === activeIdx) {
                    seg.setAttribute("data-active", "true");
                  } else {
                    seg.removeAttribute("data-active");
                  }
                });
              },
            },
          });

          // Horizontal slide heading line masks
          slides.forEach((slide) => {
            const headingMasks = slide.querySelectorAll<HTMLElement>("[data-heading-mask]");
            headingMasks.forEach((heading) => {
              const lines = heading.querySelectorAll<HTMLElement>(".line-inner");
              if (!lines.length) return;

              gsap.fromTo(
                lines,
                { yPercent: 105 },
                {
                  yPercent: 0,
                  stagger: 0.08,
                  ease: "power2.out",
                  scrollTrigger: {
                    trigger: slide,
                    containerAnimation: horizontalTween,
                    start: "left 75%",
                    end: "left 20%",
                    scrub: 0.5,
                  },
                }
              );
            });

            // Horizontal slide lead paragraph words
            const scrubParas = slide.querySelectorAll<HTMLElement>("[data-scroll-scrub]");
            scrubParas.forEach((para) => {
              const words = para.querySelectorAll<HTMLElement>(".scroll-word");
              if (!words.length) return;

              gsap.fromTo(
                words,
                { opacity: 0.2 },
                {
                  opacity: 1,
                  stagger: 0.03,
                  ease: "none",
                  scrollTrigger: {
                    trigger: slide,
                    containerAnimation: horizontalTween,
                    start: "left 75%",
                    end: "left 20%",
                    scrub: 0.4,
                  },
                }
              );
            });

            // Horizontal slide component reveals
            slide.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
              const targets = el.dataset.reveal === "stagger" ? Array.from(el.children) : el;
              gsap.from(targets, {
                autoAlpha: 0,
                y: 32,
                duration: 0.8,
                ease: "power3.out",
                stagger: 0.08,
                scrollTrigger: {
                  trigger: slide,
                  containerAnimation: horizontalTween,
                  start: "left 80%",
                  once: true,
                },
              });
            });
          });
        }

        // ── 1. Vertical Heading line masks (two-way scrub per line) ──
        const headingMasks = gsap.utils
          .toArray<HTMLElement>("[data-heading-mask]")
          .filter((el) => !el.closest(".horizontal-slide"));

        headingMasks.forEach((heading) => {
          const lines = heading.querySelectorAll<HTMLElement>(".line-inner");
          if (!lines.length) return;

          const section = heading.closest("section") || heading;
          const isLast = section.id === "contact" || section.dataset.station === "contact";

          gsap.fromTo(
            lines,
            { yPercent: 105 },
            {
              yPercent: 0,
              stagger: 0.08,
              ease: "power2.out",
              scrollTrigger: {
                trigger: section,
                start: isLast ? "top 85%" : "top 82%",
                end: isLast ? "bottom 98%" : "top 36%",
                scrub: 0.5,
              },
            }
          );
        });

        // ── 2. Vertical Lead paragraph words (two-way scrub: min 0.2 -> 1.0) ──
        const scrubParas = gsap.utils
          .toArray<HTMLElement>("[data-scroll-scrub]")
          .filter((el) => !el.closest(".horizontal-slide"));

        scrubParas.forEach((para) => {
          const words = para.querySelectorAll<HTMLElement>(".scroll-word");
          if (!words.length) return;

          const section = para.closest("section") || para;
          const isLast = section.id === "contact" || section.dataset.station === "contact";

          gsap.fromTo(
            words,
            { opacity: 0.2 },
            {
              opacity: 1,
              stagger: 0.03,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: isLast ? "top 85%" : "top 80%",
                end: isLast ? "bottom 98%" : "top 36%",
                scrub: 0.4,
              },
            }
          );
        });

        // ── 3. Vertical General component reveals (e.g. cards, grids) ──
        gsap.utils
          .toArray<HTMLElement>("[data-reveal]")
          .filter((el) => !el.closest(".horizontal-slide"))
          .forEach((el) => {
            const targets = el.dataset.reveal === "stagger" ? Array.from(el.children) : el;
            gsap.from(targets, {
              autoAlpha: 0,
              y: 32,
              duration: 0.9,
              ease: "power3.out",
              stagger: 0.08,
              scrollTrigger: { trigger: el, start: "top 86%", once: true },
            });
          });
      });

      ScrollTrigger.refresh();
      // Notify Three.js WeaveWorld that layout and pins are ready
      if (typeof window !== "undefined") {
        (window as unknown as { __weaveRefreshAnchors?: () => void }).__weaveRefreshAnchors?.();
      }
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return null;
}