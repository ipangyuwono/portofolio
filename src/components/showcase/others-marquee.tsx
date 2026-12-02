"use client";

import { useEffect, useRef } from "react";

interface Props {
  labels: readonly string[];
  lowTier: boolean;
}

/**
 * Decorative outline-only marquee drifting slowly behind the Section 05 Coverflow cards.
 * Paused automatically when scrolled offscreen via IntersectionObserver (toggles `.is-marquee-active`)
 * or when tab is hidden, hidden completely in governor `low` tier, and rendered static in reduced-motion.
 */
export function OthersMarquee({ labels, lowTier }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || lowTier) return;

    let inView = false;

    const syncClass = () => {
      el.classList.toggle("is-marquee-active", inView && !document.hidden);
    };

    const target = el.closest("section") ?? el;

    if (typeof IntersectionObserver === "undefined") {
      inView = true;
      syncClass();
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? false;
          syncClass();
        },
        { threshold: 0.02 },
      );
      io.observe(target);
      document.addEventListener("visibilitychange", syncClass);
      return () => {
        io.disconnect();
        document.removeEventListener("visibilitychange", syncClass);
      };
    }

    document.addEventListener("visibilitychange", syncClass);
    return () => document.removeEventListener("visibilitychange", syncClass);
  }, [lowTier]);

  if (lowTier || labels.length === 0) return null;

  const phrase = labels.join(" — ");

  const loopCopy = (
    <span className="others-bg-marquee-segment">
      <span>{phrase}</span>
      <span className="others-bg-marquee-sep"> — </span>
    </span>
  );

  return (
    <div ref={hostRef} className="others-bg-marquee" aria-hidden="true">
      <div className="others-bg-marquee-track">
        <div className="others-bg-marquee-content">
          {loopCopy}
          {loopCopy}
        </div>
        <div className="others-bg-marquee-content others-bg-marquee-duplicate" aria-hidden="true">
          {loopCopy}
          {loopCopy}
        </div>
      </div>
    </div>
  );
}