"use client";

import { useEffect, useState, type ReactNode } from "react";
import { allowSample } from "@/lib/sampleClient";
import { SIDEBAR_COOKIE, rememberCookie } from "@/lib/sidebar";
import { DensityProvider, useDensity } from "./Density";
import { Sidebar } from "./Sidebar";
import { Shortcuts } from "./Shortcuts";
import { Topbar } from "./Topbar";
import { useReplies } from "./useReplies";
import s from "./app.module.css";

const preference = "freshlien.sidebar.hidden";

type FrameProps = { children: ReactNode; samples: boolean; startHidden: boolean };
export function WorkspaceFrame(props: FrameProps) {
  return <DensityProvider><Frame {...props} /></DensityProvider>;
}
function Frame({ children, samples, startHidden }: FrameProps) {
  const { compact } = useDensity();
  // Before any child loads its data. Browser only: on the server this module is shared by everyone.
  if (typeof window !== "undefined") allowSample(samples);
  const [hidden, setHidden] = useState(startHidden);
  const replies = useReplies();
  useEffect(() => {
    // The choice used to live in localStorage: move it to the cookie once.
    try {
      const old = localStorage.getItem(preference);
      if (old !== null) { localStorage.removeItem(preference); rememberCookie(SIDEBAR_COOKIE, old === "1"); setHidden(old === "1"); }
    } catch { /* private browsing */ }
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
    rememberCookie(SIDEBAR_COOKIE, !hidden);
  }

  return (
    <div className={s.shell} data-workspace data-density={compact ? "compact" : "standard"}>
      <a className="workspace-skip" href="#workspace-main">Skip to workspace</a>
      <Sidebar collapsed={hidden} replies={replies} />
      <main tabIndex={-1} id="workspace-main" className={s.main}>
        <Topbar collapsed={hidden} toggle={toggle} replies={replies} />
        {children}
      </main>
      <Shortcuts />
    </div>
  );
}
