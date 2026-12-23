"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const key = "freshlien.density";
const Density = createContext({ compact: false, change: (_compact: boolean) => {} });
export const useDensity = () => useContext(Density);

export function DensityProvider({ children }: {children: ReactNode}) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    try { setCompact(localStorage.getItem(key) === "compact"); } catch { /* session only */ }
    function sync(event: StorageEvent) {
      if (event.key === key) setCompact(event.newValue === "compact");
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function change(next: boolean) {
    setCompact(next);
    try { localStorage.setItem(key, next ? "compact" : "standard"); } catch { /* session only */ }
  }
  return <Density.Provider value={{ compact, change }}>{children}</Density.Provider>;
}
