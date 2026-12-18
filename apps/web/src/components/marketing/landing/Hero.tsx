import Link from "next/link";
import { ArrowRight, CirclePlay } from "lucide-react";
import { WatchButton } from "@/components/Walkthrough";
import { CampaignPreview } from "./CampaignPreview";
import s from "./hero.module.css";

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={`container ${s.layout}`}>
        <div className={s.copy}>
          <h1>You built it.<br />Now find <span>customers.</span></h1>
          <p>Tell us about your AI app, website or business in one sentence. FreshLien finds potential customers, writes personal emails and follows up once you approve.</p>
          <div className={s.actions}>
            <Link href="/demo" className="btn btn-primary">Book a demo <ArrowRight size={16} /></Link>
            <WatchButton className={s.watch}><CirclePlay size={20} />Watch the film · 0:28</WatchButton>
          </div>
        </div>
        <CampaignPreview />
      </div>
    </section>
  );
}
