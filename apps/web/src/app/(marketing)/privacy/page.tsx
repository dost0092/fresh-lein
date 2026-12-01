import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Privacy policy", description: "How FreshLien handles your data and the data of the people you contact.", path: "/privacy" });

export default function Page() {
  return (
    <article className={`container ${s.prose}`}>
      <h1>Privacy policy</h1>
      <p className="muted">Draft — to be reviewed by counsel before launch.</p>
      <h2>Summary</h2>
      <p>FreshLien helps customers contact professionals by email on their behalf. This page will describe what data we process, why, how long we keep it and the rights of customers and the people they contact.</p>
      <h2>Contact</h2>
      <p>Questions: <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a></p>
    </article>
  );
}
