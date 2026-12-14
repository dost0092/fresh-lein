import Link from "next/link";
import { ArrowRight, CirclePlay } from "lucide-react";
import { WatchButton } from "@/components/Walkthrough";
import { backers } from "@/lib/proof";
import { ReachMarquee } from "./ReachMarquee";
import s from "./hero.module.css";

export function Hero() {
  return (
    <>
      <section className={s.hero}>
        <div className={`container ${s.layout}`}>
          <div className={s.copy}>
            {backers.length > 0 && (
              <div className={s.backers}>
                Backed by
                {backers.map((b) => <img key={b.name} src={b.src} alt={b.name} height={16} />)}
              </div>
            )}
            <h1>Raise capital with <br />cold outreach <span>on autopilot.</span></h1>
            <p>FreshLien finds investors and property buyers, writes personal emails and follows up for you. You approve every campaign before it starts.</p>
            <div className={s.actions}>
              <Link href="#try" className="btn btn-primary">Try it on your deck <ArrowRight size={16} /></Link>
              <WatchButton className={s.watch}><CirclePlay size={20} strokeWidth={1.7} />See how it works</WatchButton>
            </div>
          </div>
          <img className={s.art} src="/illustrations/outreach.webp" alt="" width={1344} height={896} fetchPriority="high" />
        </div>
      </section>
      <ReachMarquee />
    </>
  );
}
