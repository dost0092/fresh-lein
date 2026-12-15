"use client";

import { useEffect, useState } from "react";

function localHours() {
  // 18:00–02:00 in Karachi is 13:00–21:00 UTC. Use real dates so the
  // browser applies the visitor's daylight saving and fractional offsets.
  const start = new Date();
  start.setUTCHours(13, 0, 0, 0);
  const end = new Date(start);
  end.setUTCHours(21);
  const clock = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const zone = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" })
    .formatToParts(start).find(part => part.type === "timeZoneName")?.value;
  const overnight = start.getDate() !== end.getDate();
  return `${clock.format(start)} to ${clock.format(end)}${overnight ? " the next day," : ""} your time${zone ? ` (${zone})` : ""}`;
}

export function DemoHours() {
  const [hours, setHours] = useState("");
  useEffect(() => {
    const refresh = () => setHours(localHours());
    refresh();
    const timer = window.setInterval(refresh, 60 * 60 * 1000);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  return <strong>Daily · {hours || "See calendar for local times"} · Subject to availability</strong>;
}
