import Link from "next/link";
import { Check } from "lucide-react";
import { FREE_EMAILS, FREE_REPLIES, PRICE_PER_EMAIL } from "@/lib/plans";
import { CampaignPreview } from "./CampaignPreview";
import s from "./hero.module.css";

export function Coverage() {
  return (
    <section className={s.promise} aria-labelledby="promise-heading">
      <div className={`container ${s.layout}`}>
        <div>
          <div className={s.label}>Our promise</div>
          <h2 id="promise-heading">In 30 minutes, you’ll know who to email and what to say.</h2>
          <p>Bring your website or a sentence about what you sell. We’ll build your first campaign together on the call.</p>
          <ul>
            <li><Check />Pick one group of buyers to approach first.</li>
            <li><Check />Write an email that speaks to their problem.</li>
            <li><Check />Set a daily limit. Nothing sends until you approve.</li>
          </ul>
          <details>
            <summary>What’s included for free?</summary>
            <p>Your first campaign includes {FREE_EMAILS} emails across introductions and follow-ups. Read your first {FREE_REPLIES} replies in full. Sending stops when credits run out. Additional emails cost ${PRICE_PER_EMAIL.toFixed(2)} each. <Link href="/pricing">View pricing</Link></p>
          </details>
        </div>
        <CampaignPreview />
      </div>
    </section>
  );
}
