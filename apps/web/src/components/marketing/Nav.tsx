"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { solutions } from "@/lib/site";
import styles from "./marketing.module.css";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`${styles.nav} ${scrolled || open ? styles.navScrolled : ""}`}>
      <div className={`container ${styles.navInner}`}>
        <Logo />
        <nav className={styles.navLinks} aria-label="Main">
          <div className={styles.navDrop}>
            <button className={styles.navLink} aria-haspopup="true">Use cases</button>
            <div className={styles.navMenu}>
              {solutions.map((s, i) => (
                <Link key={s.slug} href={`/solutions/${s.slug}`} className={styles.navMenuItem}>
                  <span className={styles.num}>0{i + 1}</span>
                  <strong>{s.name}</strong>
                  <span>{s.short}</span>
                </Link>
              ))}
            </div>
          </div>
          <Link href="/#how" className={styles.navLink}>How it works</Link>
          <Link href="/#everything" className={styles.navLink}>Product</Link>
          <Link href="/pricing" className={styles.navLink}>Pricing</Link>
        </nav>
        <div className={styles.navCta}>
          <ThemeToggle />
          <Link href="/login" className="btn btn-quiet btn-sm">Log in</Link>
          <Link href="/signup" className="btn btn-signal btn-sm">Start free</Link>
        </div>
        <button className={styles.navBurger} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className={`${styles.mobileMenu} fade-in`}>
          {solutions.map((s) => (
            <Link key={s.slug} href={`/solutions/${s.slug}`} onClick={() => setOpen(false)}>{s.name}</Link>
          ))}
          <Link href="/pricing" onClick={() => setOpen(false)}>Pricing</Link>
          <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link href="/signup" className="btn btn-signal" style={{ flex: 1 }} onClick={() => setOpen(false)}>Start free</Link>
            <ThemeToggle className="btn btn-ghost btn-icon" />
          </div>
        </div>
      )}
    </header>
  );
}
