import { ScrollTrigger } from "@/lib/gsap";

import type { WeaveWorld } from "./world";

export interface ScrollSync {
  /** Re-measure layout (e.g. after a locale route swap) and re-sync the camera. */
  refresh(): void;
  destroy(): void;
}

/**
 * Feeds the world from GSAP ScrollTrigger: scroll offset + velocity on every update,
 * and a station re-measure whenever ScrollTrigger refreshes (resize, fonts, images).
 * ScrollTrigger is the right tool here because it already owns refresh orchestration.
 */
export function bindScrollSync(world: WeaveWorld): ScrollSync {
  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => world.setScroll(window.scrollY, self.getVelocity()),
    onRefresh: () => {
      world.refreshAnchors();
      world.setScroll(window.scrollY, 0);
    },
  });

  world.refreshAnchors();
  world.setScroll(window.scrollY, 0);

  return {
    refresh: () => ScrollTrigger.refresh(),
    destroy: () => trigger.kill(),
  };
}