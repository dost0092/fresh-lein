import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Prices } from "@/components/marketing/Prices";
import { Faq } from "@/components/marketing/Faq";
import { Welcome } from "@/components/marketing/landing/Welcome";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Pricing", description: "8¢ an email on every plan. Plans at $150, $300 and $500 a month, or a custom one. Your first 100 emails are free, no card needed.", path: "/pricing" });

export default function PricingPage() {
  return (
    <>
      <Prices />
      <section className={s.section}><div className="container"><Faq /></div></section>
      <Welcome />
    </>
  );
}
