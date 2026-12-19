"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";

function subscribeTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export function useTheme() {
  const theme = useSyncExternalStore<"dark" | "light">(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "light" ? "light" : "dark",
    () => "dark",
  );
  const set = (next: "light" | "dark") => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("fl-theme", next); } catch { /* storage unavailable */ }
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
