import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Single registration point. Always imported dynamically so GSAP (~40 kB) stays out of
 * the critical path and the page is readable before it arrives.
 */
gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };