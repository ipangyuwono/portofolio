import Link from "next/link";
import { SiteDocument } from "@/components/site-document";

export default function NotFound() {
  return (
    <SiteDocument locale="en">
      <main className="relative flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
        <div className="pointer-events-none absolute -z-10 h-96 w-96 rounded-full bg-crimson/20 blur-3xl" aria-hidden="true" />

        <div className="rounded border border-line/80 bg-void/90 p-8 sm:p-12 shadow-2xl backdrop-blur-md max-w-lg">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="h-2 w-2 rounded-full bg-crimson animate-ping" aria-hidden="true" />
            <p className="font-mono text-xs uppercase tracking-widest text-crimson-hi">
              SYS_FAULT // SECTOR_NOT_FOUND
            </p>
          </div>

          <h1 className="display text-4xl sm:text-5xl text-bone tracking-tight">
            404 <span className="text-crimson-hi">// SIGNAL LOST</span>
          </h1>

          <p className="mt-4 font-mono text-xs sm:text-sm text-mute leading-relaxed">
            The requested coordinates do not map to any active node in the cyber-weave. Return to primary command base.
          </p>

          <div className="mt-8 flex justify-center">
            <Link
              href="/"
              className="btn btn-primary font-mono text-xs uppercase tracking-widest !py-3 !px-6 shadow-[0_0_15px_rgba(225,29,63,0.3)]"
            >
              [ RETURN TO BASE ]
            </Link>
          </div>
        </div>
      </main>
    </SiteDocument>
  );
}
