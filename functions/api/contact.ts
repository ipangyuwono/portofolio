import { handleContact, type ContactEnv } from "../../src/server/contact-handler";

/**
 * POST /api/contact — same origin as the static site (Cloudflare Pages Functions).
 * All logic lives in src/server/contact-handler.ts so it can be tested without Workers.
 */
export const onRequestPost: PagesFunction<ContactEnv> = ({ request, env }) => handleContact(request, env);

/** Any other method (GET, PUT, …) gets a clean 405 instead of falling through to static assets. */
export const onRequest: PagesFunction<ContactEnv> = ({ request, env }) => handleContact(request, env);
