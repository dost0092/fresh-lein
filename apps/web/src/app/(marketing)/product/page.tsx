import { Journey } from "@/components/marketing/landing/Journey";
import { HowItWorks } from "@/components/marketing/landing/HowItWorks";
import { Network } from "@/components/marketing/landing/Network";
import { Welcome } from "@/components/marketing/landing/Welcome";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/landing/journey.module.css";

export const metadata = pageMeta({ path: "/product", title: "Product tour", description: "Follow an example campaign from a product website to a booked call." });

export default function ProductPage() {
  return (
    <>
      <section className={`${s.section} ${s.page}`}>
        <div className="container">
          <h1>From your website to a booked call.</h1>
          <Journey />
        </div>
      </section>
      <HowItWorks />
      <Network />
      <Welcome />
    </>
  );
}
