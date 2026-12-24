import { doors } from "@/lib/doors";
import { Street } from "./Street";
import { Trusted } from "./Trusted";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

/** The line, the field, and the street of people you could write to. */
export function Hero() {
  return (
    <>
      <section className={s.hero}>
        <div className={`container ${s.top}`}>
          <h1>Find your next&nbsp;yes.</h1>
          <div className={s.ask}>
            <p className={s.lead}>Give us your website. We find the customers, investors or property buyers who fit, and write to each one.</p>
            <WebsiteStart simple />
          </div>
        </div>
      </section>
      <Street {...doors()} />
      <Trusted />
    </>
  );
}
