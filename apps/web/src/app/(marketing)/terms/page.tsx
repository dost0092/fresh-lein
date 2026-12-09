import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Terms of service", description: "The terms for using FreshLien, the outreach agent for founders, dealmakers and sellers.", path: "/terms" });

export default function Page() {
  return (
    <article className={`container ${s.prose}`}>
      <h1>Terms of service</h1>
      <p className="muted">Draft — to be reviewed by counsel before launch. Last updated 8 December 2026.</p>

      <h2>The service</h2>
      <p>FreshLien finds people who fit your brief, drafts emails to them, sends the ones you approve and sorts the replies. Nothing is sent without your approval, and every campaign has a daily spending cap you set.</p>

      <h2>Your account</h2>
      <p>Keep your sign-in details safe and tell us if you think someone else has used your account. You’re responsible for what happens under it.</p>

      <h2>Using it well</h2>
      <ul>
        <li>Send only honest, relevant business messages, in your own or your company’s name.</li>
        <li>Follow the email and privacy laws that apply to you and to the people you write to.</li>
        <li>Don’t use FreshLien for spam, harassment, misleading claims or anything illegal.</li>
        <li>Respect every opt-out. We honour them automatically.</li>
      </ul>
      <p>We may pause a campaign or an account that breaks these rules or puts our sending reputation at risk.</p>

      <h2>Your content</h2>
      <p>Your decks, briefs and campaign data stay yours. You give us permission to use them only to run the service for you. Decks we score or redesign for you are yours to keep.</p>

      <h2>Payment</h2>
      <p>Your first 100 emails are free. After that you pay per email sent, as shown on the <Link href="/pricing">pricing page</Link>, and never more than the caps you set. Prices may change with notice.</p>

      <h2>Results</h2>
      <p>We work hard to find the right people and land in the inbox, but we can’t promise replies, meetings, investment or sales. Decisions always belong to the people you contact.</p>

      <h2>Liability</h2>
      <p>The service is provided as is. To the extent the law allows, our liability is limited to what you paid us in the twelve months before a claim.</p>

      <h2>Ending</h2>
      <p>You can stop any time and close your account from settings or by writing to us. See the <Link href="/privacy">privacy policy</Link> for what happens to your data.</p>

      <h2>Contact</h2>
      <p>Questions: <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a></p>
    </article>
  );
}
