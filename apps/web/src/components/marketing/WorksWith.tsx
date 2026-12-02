import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import styles from "./marketing.module.css";

// Who FreshLien is built for, each card opening the page that shows how it works for them.
export const BUILT_FOR: { id: string; icon: IconName; who: string; line: string; tag: string; href: string }[] = [
  { id: "fundraising", icon: "raise", who: "Founders raising", line: "Angels and seed funds that already back your space.", tag: "Fundraising", href: "/solutions/fundraising" },
  { id: "real-estate", icon: "home", who: "Real estate investors", line: "Cash buyers and small funds for the deal you need to move.", tag: "Real estate", href: "/solutions/real-estate" },
  { id: "new-founders", icon: "launch", who: "New founders", line: "Your first ten customers, before you hire anyone in sales.", tag: "First customers", href: "/solutions/sales" },
  { id: "lenders", icon: "company", who: "Brokers & lenders", line: "Borrowers, buyers and partners in the markets you serve.", tag: "Lending", href: "/solutions/real-estate" },
  { id: "sales", icon: "target", who: "Sales teams", line: "Meetings with the accounts you name, in every market.", tag: "Pipeline", href: "/solutions/sales" },
  { id: "agencies", icon: "partners", who: "Agencies & studios", line: "Clients who hire partners like you, one workspace each.", tag: "New clients", href: "/solutions/agencies" },
];

// Four copies make the track long enough to loop; -25% moves exactly one copy.
const COPIES = 4;

export function WorksWith() {
  return (
    <section className={styles.partners} aria-labelledby="works-title">
      <div className={`container ${styles.partnersHead}`}>
        <span className="label-mono">Built for</span>
        <h2 id="works-title" className={styles.partnersTitle}>
          Made for the people who <span className="serif">close deals.</span>
        </h2>
        <p className={styles.partnersSub}>
          Raising a round, moving a property or landing your first customers: one agent finds who to talk to, writes to them, and brings you the replies.
        </p>
      </div>

      <div className={styles.pmRow}>
        <div className={styles.pmTrack}>
          {Array.from({ length: COPIES }, (_, copy) => (
            <ul key={copy} className={styles.pmSet} aria-hidden={copy > 0 || undefined}>
              {BUILT_FOR.map((b) => (
                <li key={b.id}>
                  <Link href={b.href} className={styles.forCard} tabIndex={copy > 0 ? -1 : undefined}>
                    <span className={styles.forTop}>
                      <span className={styles.forIcon}><Icon name={b.icon} size="sm" /></span>
                      <span className={styles.forTag}>{b.tag}</span>
                    </span>
                    <b className={styles.forWho}>{b.who}</b>
                    <span className={styles.forLine}>{b.line}</span>
                    <span className={styles.forMore}>See how <Icon name="arrow-right" size="xs" /></span>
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
