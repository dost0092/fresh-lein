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
            <p className={s.lead}>FreshLien searches <b>105M+ companies</b> and <b>80M+ decision makers</b> for the customers, investors or property buyers who fit you, then writes to each one.</p>
            <WebsiteStart simple />
          </div>
        </div>
      </section>
      <Street {...doors()} />
      <Trusted />
    </>
  );
}
