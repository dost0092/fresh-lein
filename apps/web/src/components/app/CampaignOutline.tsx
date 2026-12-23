import { Check, CircleAlert, Globe2, MapPin, Signature, Users, ArrowUpRight } from "lucide-react";
import s from "./new.module.css";

export function CampaignPath({ review = false, managed }: { review?: boolean; managed: boolean }) {
  return <ol aria-label="Campaign steps" className={s.route}>
    {["Brief", "Review", managed ? "Team setup" : "Launch"].map((label, index) => {
      const current = Number(review);
      return <li key={label} aria-current={index === current ? "step" : undefined} data-complete={index < current || undefined}>
        <span>{index < current ? <Check size={13} aria-label="Completed" /> : index + 1}</span>{label}
      </li>;
    })}
  </ol>;
}

type Outline = { site: string; invalid: boolean; audience: string; market: string; sender: string; brief: string; ready: boolean; managed: boolean; scanning: boolean };
export function CampaignOutline({ site, invalid, audience, market, sender, brief, ready, managed, scanning }: Outline) {
  const rows = [
    { icon: Globe2, label: "Source", value: invalid ? "Check website" : site || (brief ? "Written brief" : "Add a website or brief"), target: site || invalid || !brief ? "campaign-website" : "campaign-brief" },
    { icon: Users, label: "Audience", value: audience },
    { icon: MapPin, label: "Market", value: market || "All markets" },
    { icon: Signature, label: "Sender", value: sender || "Not set" },
  ];
  return <aside aria-label="Campaign outline" className={s.outline}>
    <h2>Campaign outline</h2>
    <dl>{rows.map(({icon: Glyph, label, value, target}) => <div key={label}>
      <dt><Glyph size={15} aria-hidden />{label}</dt>
      <dd>{target ? <button type="button" onClick={() => (document.getElementById(target) ?? document.getElementById("campaign-website"))?.focus()}>{value}<ArrowUpRight size={13} aria-hidden /></button> : value}</dd>
    </div>)}</dl>
    <div role="status">
      {ready ? <Check size={16} aria-hidden /> : invalid ? <CircleAlert size={16} aria-hidden /> : null}
      <b>{invalid ? "Check the domain" : ready ? scanning ? "Ready to scan" : "Ready for review" : "What happens next"}</b>
      <p>{managed ? "Review the brief and first email before our team sets up outreach." : "Review the audience and email sequence before you start sending."}</p>
    </div>
  </aside>;
}
