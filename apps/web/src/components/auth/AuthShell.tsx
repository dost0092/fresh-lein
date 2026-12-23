"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Person } from "@/components/ui/Identity";
import { letterSets } from "@/lib/letters";
import s from "./auth.module.css";

/** Sign-in on the left. On the right, an example email to the kind of person you want to reach. */
export function AuthShell({ children, goal }: { children: React.ReactNode; goal: string; name?: string }) {
  const typed = goal.trim();
  const set = useMemo(() => {
    const g = typed.toLowerCase();
    const id = /\b(raise|raising|investors?|angels?|seed|funds?)\b/.test(g) ? "fundraising"
      : /property|apartment|real estate|\bbed\b|\barv\b|brokerage|homes?\b/.test(g) ? "real-estate"
      : /partner|resell|referral/.test(g) ? "agencies"
      : /cfo|cto|heads? of|\bvp\b|b2b|procure/.test(g) ? "sales" : "customers";
    return letterSets.find((f) => f.id === id)!;
  }, [typed]);

  const letter = set.letters[0];

  return (
    <main className={s.shell}>
      <section className={s.left}>
        <div className={s.top}><Logo /><ThemeToggle /></div>
        <div className={s.formWrap}>{children}</div>
        <p className={s.foot}>By continuing you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>.</p>
      </section>
      <aside className={s.right}>
        <div className={s.goal} aria-live="polite">
          <h2>{typed || "You built it. We’ll find the customers."}</h2>
          <p>Nothing sends without your OK. A reply stops the follow-ups.</p>
        </div>
        <div className={s.scene}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/photos/signin.webp" alt="" width={1600} height={1067} />
          <article className={s.letter} key={letter.name}>
            <header><Person name={letter.name} size={36} /><div><b>{letter.name}</b><span>{letter.role}, {letter.org}</span></div><small>Example</small></header>
            <p>{letter.draft}</p>
          </article>
        </div>
      </aside>
    </main>
  );
}
