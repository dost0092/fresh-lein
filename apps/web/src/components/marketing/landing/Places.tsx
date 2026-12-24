import Link from "next/link";
import { ArrowRight } from "lucide-react";
import s from "./places.module.css";

// The three jobs, as the three kinds of door they knock on.
const PLACES = [
  { photo: "street-shop", title: "Win customers", body: "Describe what you sell. FreshLien finds the businesses that need it and the person who decides.", href: "/solutions/b2b-sales", link: "Selling to businesses" },
  { photo: "street-office", title: "Raise from investors", body: "Upload your deck. FreshLien matches your round with funds and angels who back your stage.", href: "/solutions/investors", link: "Raising a round" },
  { photo: "street-home", title: "Sell property", body: "Add the project. FreshLien reaches buyers and brokerages in the market you choose.", href: "/solutions/property", link: "Selling property" },
];

export function Places() {
  return (
    <section data-flush id="use-cases" className={s.places}>
      <div className="container">
        <h2 className="h-section">Shops, offices, front doors. Whoever you need to reach.</h2>
        <div className={s.row}>
          {PLACES.map(p => (
            <article key={p.photo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/photos/doors/${p.photo}.webp`} alt="" width={1200} height={1500} loading="lazy" />
              <h3>{p.title}</h3>
              <p>{p.body}</p>
              <Link href={p.href}>{p.link} <ArrowRight size={17} aria-hidden="true" /></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
