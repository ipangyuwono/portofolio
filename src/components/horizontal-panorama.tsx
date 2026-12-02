"use client";

import { ui, type Locale } from "@/content/site";
import { OthersHome } from "./others-home";
import { ShowcaseHome } from "./showcase-home";
import { WorkHome } from "./work-home";

export function HorizontalPanorama({ locale }: { locale: Locale }) {
  const L = ui.horizontalGlide;

  return (
    <div id="horizontal-panorama" className="horizontal-panorama-container" data-horizontal-panorama>
      <div className="horizontal-panorama-viewport" data-horizontal-viewport>
        {/* Futuristic Cyber / Editorial HUD Bar */}
        <div className="horizontal-hud" aria-hidden="true">
          <div className="horizontal-hud-left">
            <span className="font-mono text-[0.68rem] tracking-widest text-crimson-hi font-bold flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-crimson animate-pulse" />
              {L.badge[locale]}
            </span>
            <span className="font-mono text-[0.62rem] tracking-wider text-mute hidden md:inline">
              [ {L.prompt[locale]} ]
            </span>
          </div>

          <div className="horizontal-hud-segments font-mono text-[0.65rem] tracking-wider hidden sm:flex">
            <span className="hud-seg" data-seg="work" data-active="true">
              {L.work[locale]}
            </span>
            <span className="hud-seg-divider text-line mx-1">──➔</span>
            <span className="hud-seg" data-seg="showcase">
              {L.showcase[locale]}
            </span>
            <span className="hud-seg-divider text-line mx-1">──➔</span>
            <span className="hud-seg" data-seg="others">
              {L.others[locale]}
            </span>
          </div>

          <div className="horizontal-hud-progress-track">
            <div className="horizontal-hud-progress-bar" data-horizontal-progress />
          </div>
        </div>

        {/* Sliding Track containing the sections */}
        <div className="horizontal-panorama-track" data-horizontal-track>
          <div className="horizontal-slide" data-slide="work">
            <WorkHome locale={locale} />
          </div>
          <div className="horizontal-slide" data-slide="showcase">
            <ShowcaseHome locale={locale} />
          </div>
          <div className="horizontal-slide" data-slide="others">
            <OthersHome locale={locale} />
          </div>
        </div>
      </div>
    </div>
  );
}