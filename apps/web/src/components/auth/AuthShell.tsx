import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import s from "./auth.module.css";

const POINTS = ["Set up with you on a 30-minute call", "Approve once, then it runs on its own", "Nothing sends without your stamp"];

/** The product itself, on the same indigo stage as the landing page. Shows what they typed, live. */
function Stage({ goal }: { goal: string }) {
  return (
    <div className={s.panel}>
      <p className={s.kicker}>For founders, funds and property teams</p>
      <h2 className={s.panelTitle}>Campaigns that run themselves. Replies that come to you.</h2>
      <figure className={s.shot}>
        <div className={s.browser}>
          <div className={s.browserBar} aria-hidden="true">
            <span className={s.dots}><i /><i /><i /></span>
            <span className={s.url}><Icon name="lock" size="xs" />freshlien.com/app/campaigns</span>
          </div>
          <img
            src="/product/campaigns.webp" width={2400} height={1300} decoding="async"
            alt="The FreshLien campaigns table: status, daily budget, people contacted, reply rate and interest per campaign."
          />
        </div>
        <img className={s.reply} src="/product/reply.webp" width={1200} height={578} decoding="async" alt="A reply in the inbox: an investor asks for the deck and times for a call." />
        {goal && (
          <div className={s.brief} aria-live="polite">
            <span>Your first search</span>
            <b>{goal}</b>
          </div>
        )}
      </figure>
      <ul className={s.points}>
        {POINTS.map((p) => <li key={p}><Icon name="check" size="sm" />{p}</li>)}
      </ul>
    </div>
  );
}

export function AuthShell({ children, goal }: { children: React.ReactNode; goal: string; name?: string }) {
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
      <aside className={s.right}>
        <Stage goal={goal.trim()} />
      </aside>
    </main>
  );
}
