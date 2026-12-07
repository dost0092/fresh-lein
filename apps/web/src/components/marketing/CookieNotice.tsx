"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import s from "./marketing.module.css";

const KEY = "fl-cookies-seen";

/**
 * FreshLien sets only essential cookies (sign-in, preferences) and runs no ads or tracking,
 * so this is a notice, not a consent prompt. It shows once and remembers it was read.
 */
export function CookieNotice() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(KEY)) return; } catch { return; /* storage blocked: stay quiet */ }
    // Wait for the first scroll (or a few seconds) so the first screen stays clear.
    const show = () => { setOpen(true); window.removeEventListener("scroll", show); clearTimeout(t); };
    const t = setTimeout(show, 6000);
    window.addEventListener("scroll", show, { passive: true, once: true });
    return () => { window.removeEventListener("scroll", show); clearTimeout(t); };
  }, []);
  if (!open) return null;

  function close() {
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    setOpen(false);
  }

  return (
    <div className={s.cookie} role="region" aria-label="Cookies">
      <p>
        <b>Only the cookies we need.</b> We use essential cookies to keep you signed in and remember your settings.
        No ads, no tracking. <Link href="/cookies">Cookie policy</Link>
      </p>
      <button type="button" className="btn btn-primary" onClick={close}>OK</button>
    </div>
  );
}
