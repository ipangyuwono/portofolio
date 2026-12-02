"use client";

import { useEffect, useState } from "react";

export function StageClock() {
  const [times, setTimes] = useState<{ JKT: string; TYO: string; UTC: string }>({
    JKT: "--:--",
    TYO: "--:--",
    UTC: "--:--",
  });

  useEffect(() => {
    const formatters = {
      JKT: new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      TYO: new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Tokyo",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      UTC: new Intl.DateTimeFormat("en-GB", {
        timeZone: "UTC",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    };

    const update = () => {
      if (document.hidden) return;
      const now = new Date();
      setTimes({
        JKT: formatters.JKT.format(now),
        TYO: formatters.TYO.format(now),
        UTC: formatters.UTC.format(now),
      });
    };

    update();

    let timer: number;
    const scheduleNext = () => {
      const now = new Date();
      const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
      timer = window.setTimeout(() => {
        update();
        scheduleNext();
      }, msUntilNextMinute);
    };
    scheduleNext();

    const onVisibilityChange = () => {
      if (!document.hidden) update();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 font-mono text-xs tabular-nums text-mute/80"
      aria-label="Global Local Times"
    >
      <div className="flex items-center gap-1.5">
        <span className="font-semibold text-crimson-hi tracking-wider">JKT</span>
        <span className="inline-block w-[3.2rem] text-left text-bone font-medium">{times.JKT}</span>
      </div>
      <span className="text-line/40 select-none" aria-hidden="true">·</span>
      <div className="flex items-center gap-1.5">
        <span className="font-semibold text-mute tracking-wider">TYO</span>
        <span className="inline-block w-[3.2rem] text-left text-bone font-medium">{times.TYO}</span>
      </div>
      <span className="text-line/40 select-none" aria-hidden="true">·</span>
      <div className="flex items-center gap-1.5">
        <span className="font-semibold text-mute tracking-wider">UTC</span>
        <span className="inline-block w-[3.2rem] text-left text-bone font-medium">{times.UTC}</span>
      </div>
    </div>
  );
}
