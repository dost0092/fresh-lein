"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import s from "./app.module.css";

const preference = "freshlien.sidebar.hidden";

export function WorkspaceFrame({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try { setHidden(localStorage.getItem(preference) === "1"); } catch { /* private browsing */ }
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "b") return;
      if (!matchMedia("(min-width: 901px)").matches || document.querySelector('[aria-modal="true"]:not([inert]),dialog[open]')) return;
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest("input, textarea, select"))) return;
      e.preventDefault();
      document.getElementById("sidebar-toggle")?.click();
      document.getElementById("sidebar-toggle")?.focus();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  function toggle() {
    setHidden(!hidden);
    try { localStorage.setItem(preference, hidden ? "0" : "1"); } catch { /* session only */ }
  }

  return (
    <div className={s.shell} data-workspace>
      <Sidebar collapsed={hidden} />
      <main id="workspace-main" className={s.main}>
        <Topbar collapsed={hidden} toggle={toggle} />
        {children}
      </main>
    </div>
  );
}
