import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./welcome.module.css";

/** The last section is the room behind the open door. */
export function Welcome() {
  return (
    <section data-flush className={s.room}>
      <div className="container">
        <div className={s.copy}>
          <h2>See who opens the door.</h2>
          <p>Your first {FREE_EMAILS} emails are free. You check the list of people and every draft before anything sends.</p>
          <WebsiteStart />
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.leaf} src="/photos/doors/pink.webp" alt="" width={390} height={880} loading="lazy" />
    </section>
  );
}
