import Link from "next/link";
import { Brand, brandColor } from "@/components/ui/Brand";
import styles from "./marketing.module.css";

// Only tools FreshLien works with today, each linking to where it's used. This is not a
// customer list: CRMs, Slack and mail clients join the row when they ship, and real
// partner or customer logos go here only once there's permission to show them.
export const WORKS_WITH = [
  { id: "anthropic", name: "Anthropic", how: "Powers the agent", href: "/#everything" },
  { id: "claude", name: "Claude", how: "MCP server", href: "/app/integrations#mcp" },
  { id: "cursor", name: "Cursor", how: "MCP server", href: "/app/integrations#mcp" },
  { id: "stripe", name: "Stripe", how: "Revenue, read-only", href: "/app/room" },
  { id: "github", name: "GitHub", how: "Shipping cadence", href: "/app/room" },
  { id: "sheets", name: "Google Sheets", how: "CSV export", href: "/app/leads" },
  { id: "mcp", name: "MCP", how: "Any client", href: "/app/integrations#mcp" },
];

// Four copies make the track long enough to loop; -25% moves exactly one copy.
const COPIES = 4;

export function WorksWith() {
  return (
    <section className={styles.partners} aria-labelledby="works-title">
      <div className={`container ${styles.partnersHead}`}>
        <span className="label-mono">Works with</span>
        <h2 id="works-title" className={styles.partnersTitle}>
          Working with <span className="serif">industry leaders.</span>
        </h2>
        <p className={styles.partnersSub}>
          FreshLien runs on Anthropic&rsquo;s Claude, connects to Stripe and GitHub, and plugs into the tools your team already uses.
        </p>
      </div>

      <div className={styles.pmRow}>
        <div className={styles.pmTrack}>
          {Array.from({ length: COPIES }, (_, copy) => (
            <ul key={copy} className={styles.pmSet} aria-hidden={copy > 0 || undefined}>
              {WORKS_WITH.map((b) => (
                <li key={b.id}>
                  <Link
                    href={b.href}
                    className={styles.partnerCard}
                    tabIndex={copy > 0 ? -1 : undefined}
                    style={{ ["--brand" as string]: brandColor(b.id) ?? "var(--fg)" }}
                    aria-label={`${b.name}: ${b.how}`}
                  >
                    <span className={styles.partnerMark}><Brand id={b.id} size={20} title="" /><b>{b.name}</b></span>
                    <span className={styles.partnerHow}>{b.how}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
        <span className={`${styles.pmFade} ${styles.pmFadeL}`} aria-hidden="true" />
        <span className={`${styles.pmFade} ${styles.pmFadeR}`} aria-hidden="true" />
      </div>
    </section>
  );
}
