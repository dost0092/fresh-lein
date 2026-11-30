import Link from "next/link";
import { Logo } from "@/components/Logo";
import { solutions } from "@/lib/site";
import styles from "./marketing.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerGrid}`}>
        <div>
          <Logo />
          <p className="muted" style={{ marginTop: 14, maxWidth: 300, fontSize: 14 }}>
            Say who you need to reach. FreshLien finds them, writes to them, follows up and hands you the replies.
          </p>
        </div>
        <div>
          <h4 className="label-mono">Use cases</h4>
          {solutions.map((s) => <Link key={s.slug} href={`/solutions/${s.slug}`}>{s.name}</Link>)}
        </div>
        <div>
          <h4 className="label-mono">Product</h4>
          <Link href="/#how">How it works</Link>
          <Link href="/#everything">Integrations & MCP</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/app">Open the app</Link>
        </div>
        <div>
          <h4 className="label-mono">Company</h4>
          <a href="mailto:hello@freshlien.com">Contact</a>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
      <div className="container">
        <p className={styles.footerWord} aria-hidden="true">Fresh<em>lien</em></p>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} FreshLien</span>
          <span className="mono" style={{ fontSize: 12 }}>Nothing sends without your approval.</span>
        </div>
      </div>
    </footer>
  );
}
