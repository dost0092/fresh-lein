import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PricingDial } from "@/components/marketing/PricingDial";
import { Faq } from "@/components/marketing/Faq";
import { Welcome } from "@/components/marketing/landing/Welcome";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Pricing", description: "Every account starts with 100 free emails, no card needed. Then pick any volume up to 20,000 emails a month and pay for what you send.", path: "/pricing" });

export default function PricingPage() {
  return (
    <>
      <PricingDial />
      <section className={s.section}><div className="container"><Faq /></div></section>
      <Welcome />
    </>
  );
}
