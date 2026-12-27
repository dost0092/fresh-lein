"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { Tooltip } from "@/components/ui/Tooltip";

function subscribeTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-theme-choice"] });
  return () => observer.disconnect();
}

export type ThemeChoice = "light" | "dark" | "system";

const DARK = "(prefers-color-scheme: dark)";
let followed = false;
/** "system" follows the computer, now and when it changes. */
export function chooseTheme(next: ThemeChoice) {
  const root = document.documentElement;
  if (next === "system") {
    // The script in the page head follows it from the next visit on; this covers the first one.
    if (!followed && root.dataset.themeChoice !== "system") {
      followed = true;
      matchMedia(DARK).addEventListener("change", (e) => { if (root.dataset.themeChoice === "system") root.dataset.theme = e.matches ? "dark" : "light"; });
    }
    root.dataset.themeChoice = "system";
  } else delete root.dataset.themeChoice;
  root.dataset.theme = next === "system" ? (matchMedia(DARK).matches ? "dark" : "light") : next;
  try { localStorage.setItem("fl-theme", next); } catch { /* storage unavailable */ }
}

export function useTheme() {
  const theme = useSyncExternalStore<"dark" | "light">(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "light" ? "light" : "dark",
    () => "dark",
  );
  const choice = useSyncExternalStore<ThemeChoice>(
    subscribeTheme,
    () => document.documentElement.dataset.themeChoice === "system" ? "system" : document.documentElement.dataset.theme === "light" ? "light" : "dark",
    () => "light",
  );
  const set = chooseTheme;
  const toggle = () => set(theme === "dark" ? "light" : "dark");
  return { theme, choice, toggle, set };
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
