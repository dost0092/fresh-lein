import type { Metadata } from "next";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = { title: "Terms of service" };

export default function Page() {
  return (
    <article className={`container ${s.prose}`}>
      <h1>Terms of service</h1>
      <p className="muted">Draft — to be reviewed by counsel before launch.</p>
      <h2>Summary</h2>
      <p>FreshLien helps customers contact professionals by email on their behalf. This page will describe what data we process, why, how long we keep it and the rights of customers and the people they contact.</p>
      <h2>Contact</h2>
      <p>Questions: <a href="mailto:hello@freshlien.com">hello@freshlien.com</a></p>
    </article>
  );
}
