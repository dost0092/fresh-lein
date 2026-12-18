import { CampaignPreview } from "./CampaignPreview";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={`container ${s.layout}`}>
        <div className={s.copy}>
          <h1>You built it.<br />Now find <span>customers.</span></h1>
          <p>Start with your website. FreshLien finds businesses that could use your product, writes a personal email to each one and follows up after you approve.</p>
          <WebsiteStart />
        </div>
        <CampaignPreview />
      </div>
    </section>
  );
}
