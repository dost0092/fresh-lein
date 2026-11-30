"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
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

// The first interaction on the site: type a goal, land in the agent with it.
export function HeroAsk() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [ph, setPh] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setPh((n) => (n + 1) % placeholders.length), 2800);
    return () => clearInterval(id);
  }, []);

  const go = (text: string) => router.push(`/signup?prompt=${encodeURIComponent(text.trim())}`);

  return (
    <form className={styles.ask} onSubmit={(e) => { e.preventDefault(); if (value.trim()) go(value); }}>
      <div className={styles.askRow}>
        <input
          className={styles.askInput}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholders[ph]}
          aria-label="Who do you need to reach?"
        />
        <button className="btn btn-signal" type="submit" disabled={!value.trim()}>
          Start <ArrowRight size={15} />
        </button>
      </div>
      <div className={styles.askFoot}>
        <div className={styles.askChips}>
          {chips.map((c) => (
            <button type="button" key={c.label} className={styles.askChip} onClick={() => go(c.text)}>{c.label}</button>
          ))}
        </div>
        <span>Free · 100 people found · 5 emailed</span>
      </div>
    </form>
  );
}
