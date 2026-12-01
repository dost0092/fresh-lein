"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import styles from "./marketing.module.css";

const placeholders = [
  "Find seed investors for my fintech…",
  "Cash buyers for a duplex in Atlanta…",
  "Heads of risk at mid-size US banks…",
  "Family offices backing real-estate debt…",
];

const chips = [
  { label: "Investors", text: "Find seed investors in the US who back B2B software" },
  { label: "Buyers", text: "Find cash buyers for a 3-bed house in Tampa, 30% under ARV" },
  { label: "Customers", text: "Find heads of operations at logistics companies in Texas" },
];

/** Other parts of the page (the example marquee) drop a prompt into the hero box with this. */
export const PREFILL_EVENT = "fl:prefill";

// The first interaction on the site: type a goal, land in the agent with it.
export function HeroAsk() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [ph, setPh] = useState(0);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setPh((n) => (n + 1) % placeholders.length), 3200);
    return () => clearInterval(id);
  }, []);

  function fill(text: string, chip: string | null = null) {
    setValue(text);
    setActive(chip);
    inputRef.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    const onPrefill = (e: Event) => fill((e as CustomEvent<string>).detail);
    window.addEventListener(PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_EVENT, onPrefill);
  }, []);

  const go = (text: string) => router.push(`/signup?prompt=${encodeURIComponent(text.trim())}`);

  return (
    <form id="hero-ask" className={styles.ask} onSubmit={(e) => { e.preventDefault(); if (value.trim()) go(value); }}>
      <div className={styles.askRow}>
        <div className={styles.askField}>
          <input
            ref={inputRef}
            className={styles.askInput}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (active && chips.find((c) => c.label === active)?.text !== e.target.value) setActive(null);
            }}
            aria-label="Who do you need to reach?"
          />
          {/* Placeholder as stacked layers so it cross-fades instead of jumping. */}
          {!value && placeholders.map((p, i) => (
            <span key={p} className={`${styles.askPh} ${i === ph ? styles.askPhOn : ""}`} aria-hidden="true">{p}</span>
          ))}
        </div>
        <button className="btn btn-signal btn-lg" type="submit" disabled={!value.trim()}>
          Start <ArrowIcon size={11} />
        </button>
      </div>
      <div className={styles.askFoot}>
        <div className={styles.askChips}>
          {chips.map((c) => (
            <button type="button" key={c.label} className={styles.askChip} aria-pressed={active === c.label} onClick={() => fill(c.text, c.label)}>{c.label}</button>
          ))}
        </div>
        <span>Free · 100 people found · 5 emailed</span>
      </div>
    </form>
  );
}
