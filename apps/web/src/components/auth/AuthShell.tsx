import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import s from "./auth.module.css";

const POINTS = ["Review every campaign before it sends", "Follow-ups stop on reply"];

/** The product itself, on the same indigo stage as the landing page. Shows what they typed, live. */
function Stage({ goal }: { goal: string }) {
  return (
    <div className={s.panel}>
      <p className={s.kicker}>For AI voice agencies</p>
      <h2 className={s.panelTitle}>From the first email to a booked voice demo.</h2>
      <figure className={s.shot}>
        <div className={s.browser}>
          <div className={s.browserBar} aria-hidden="true">
            <span className={s.dots}><i /><i /><i /></span>
            <span className={s.url}><Icon name="lock" size="xs" />freshlien.com/app/new</span>
          </div>
          <img src="/video/voice-demo.webp" width={1440} height={810} alt="A sample dental outreach campaign for an AI voice agency." />
        </div>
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
