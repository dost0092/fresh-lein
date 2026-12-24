"use client";

import { useEffect } from "react";

/** Old campaign links used fragments, which never reach server redirects. */
export function LegacyHash() {
  useEffect(() => {
    const forward = () => {
      if (location.hash === "#try" || location.hash === "#start") location.replace("/demo");
    };
    forward();
    window.addEventListener("hashchange", forward);
    return () => window.removeEventListener("hashchange", forward);
  }, []);
  return null;
}
