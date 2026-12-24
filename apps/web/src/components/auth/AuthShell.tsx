"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Doorway } from "@/components/doors/Doorway";
import { letterSets } from "@/lib/letters";
import type { DoorName } from "@/lib/doorArt";
import s from "./auth.module.css";

const DOOR: Record<string, DoorName> = { fundraising: "lagoon", "real-estate": "navy", agencies: "pink", sales: "oak", customers: "signal" };

/** Sign-in on the left. On the right, a door that opens once your details are in. */
export function AuthShell({ children, goal, open = false }: { children: React.ReactNode; goal: string; open?: boolean }) {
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
      <aside className={s.right} aria-hidden="true">
        <Doorway door="oak" />
        <Doorway key={set.id} door={set.id === "sales" ? "mint" : DOOR[set.id]} open={open} className={s.yours}>
          <small>Example email to {letter.name}, {letter.role.toLowerCase()}</small>
          <p>{letter.draft}</p>
        </Doorway>
        <Doorway door="azure" />
      </aside>
    </main>
  );
}
