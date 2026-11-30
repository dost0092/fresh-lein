"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import s from "./auth.module.css";

// Deterministic barcode from the goal text so the pass feels like *theirs*.
function bars(seed: string) {
  let h = 2166136261;
  for (const c of seed || "freshlien") h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Array.from({ length: 48 }, (_, i) => {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) ^ i;
    return 0.25 + ((h >>> 0) % 100) / 130;
  });
}

export function BoardingPass({ goal, name }: { goal: string; name: string }) {
  const code = (goal || "freshlien").replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase().padEnd(3, "X");
  return (
    <div className={s.pass} aria-label="Your first campaign">
      <div className={s.passHead}><span>FreshLien · Boarding pass</span><span>FL-{code}1</span></div>
      <div className={s.passBody}>
        <div className={s.route}>
          <div><b>YOU</b><small>{name || "Passenger"}</small></div>
          <span className={s.routeLine} />
          <div style={{ textAlign: "right" }}><b>YES</b><small>First replies</small></div>
        </div>
        <p className={s.goal}>{goal ? `“${goal}”` : "“Tell us who you need to reach.”"}</p>
        <div className={s.passGrid}>
          <div><span>Found</span><b>100</b></div>
          <div><span>Emailed</span><b>5 free</b></div>
          <div><span>Gate</span><b>Approve</b></div>
        </div>
      </div>
      <div className={s.tear} />
      <div className={s.barcode} aria-hidden="true">{bars(goal).map((w, i) => <i key={i} style={{ flex: w }} />)}</div>
    </div>
  );
}

export function AuthShell({ children, goal, name }: { children: React.ReactNode; goal: string; name: string }) {
  return (
    <main className={s.shell}>
      <section className={s.left}>
        <div className={s.top}>
          <Logo />
          <ThemeToggle />
        </div>
        <div className={s.formWrap}>{children}</div>
        <p className={s.foot}>By continuing you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>.</p>
      </section>
      <aside className={`${s.right} dots`}>
        <div className={`${s.rightGlow} signal-glow`} />
        <BoardingPass goal={goal} name={name} />
      </aside>
    </main>
  );
}
