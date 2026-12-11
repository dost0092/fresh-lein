"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);
  const set = (next: "light" | "dark") => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("fl-theme", next); } catch { /* storage unavailable */ }
    setTheme(next);
  };
  const toggle = () => set(theme === "dark" ? "light" : "dark");
  return { theme, toggle, set };
}

export function ThemeToggle({ className = "btn btn-quiet btn-sm btn-icon" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <Tooltip label={theme === "dark" ? "Light mode" : "Dark mode"} side="bottom" align="end">
      <button className={className} onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
        {theme === "dark" ? <Icon name="sun" size="md" /> : <Icon name="moon" size="md" />}
      </button>
    </Tooltip>
  );
}
