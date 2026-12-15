import Link from "next/link";
import { ProductTour } from "@/components/marketing/landing/ProductTour";
import { HowItWorks } from "@/components/marketing/landing/HowItWorks";
import { Network } from "@/components/marketing/landing/Network";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/landing/story.module.css";

export const metadata = pageMeta({ path: "/product", title: "Product tour", description: "Follow an example campaign from an outreach brief to a booked call. Watch the FreshLien workspace tutorials." });

export default function ProductPage() {
  return (
    <>
      <section className={s.product}>
        <div className="container">
          <header className={s.intro}>
            <p>Product tour</p>
            <h1>Follow a campaign from the first brief to a call.</h1>
            <span>Explore a sample campaign step by step. See what Autopilot handles and where you review the work.</span>
          </header>
          <ProductTour />
          <div className={s.actions}>
            <Link className="btn btn-primary" href="/demo">Book a demo</Link>
            <Link className="btn btn-ghost" href="#tutorials">Browse tutorials</Link>
          </div>
        </div>
      </section>
      <HowItWorks />
      <Network />
    </>
  );
}
