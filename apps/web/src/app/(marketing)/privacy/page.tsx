import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Privacy policy", description: "How FreshLien handles your data and the data of the people you contact.", path: "/privacy" });

export default function Page() {
  return (
    <article className={`container ${s.prose}`}>
      <h1>Privacy policy</h1>
      <p className="muted">Draft — to be reviewed by counsel before launch. Last updated 8 December 2026.</p>

      <h2>Who we are</h2>
      <p>FreshLien is an outreach agent: it finds professionals who fit what you’re raising, selling or offering, emails them on your behalf once you approve, and brings you the replies. This policy covers our customers and the professionals our customers contact.</p>

      <h2>What we collect from customers</h2>
      <ul>
        <li><b>Account details:</b> your name, email address and company.</li>
        <li><b>What you give us to work from:</b> decks, documents, websites and briefs you upload or describe.</li>
        <li><b>Campaign data:</b> the people you approve, the emails sent, the replies and your notes.</li>
        <li><b>Data Room sources:</b> a read-only Stripe key and a public GitHub repository, used once to read your numbers. The key is never stored.</li>
        <li><b>Bookings and newsletter:</b> the name and email you leave when you book a call or subscribe.</li>
        <li><b>Billing:</b> handled by our payment processor. We never see or store full card numbers.</li>
      </ul>

      <h2>Data about the people you contact</h2>
      <p>We use business contact data — name, job title, company and work email — from our data provider to find professionals who fit a campaign. We use it only to send relevant business emails that you approved. Every email carries a one-click opt-out, and anyone who opts out is never contacted by that sender again.</p>

      <h2>Why we use it</h2>
      <p>To run the service you signed up for, to keep it secure, to answer you and to meet legal obligations. Contacting professionals about relevant business is based on legitimate interest, balanced by the opt-out above. We don’t sell personal data.</p>

      <h2>Website scans</h2>
      <p>When you request a scan, we use the public domain and discard paths, query strings and fragments. We read the public homepage ourselves first. If it needs a browser to load, we may send the domain to Apify or Crawl4AI, and we may look it up in web search and Wikidata. An AI provider (Google or Anthropic) may receive the public homepage text, or the one line you type about your business, to suggest customers and draft a message; Google may use that text to improve its products. Example businesses come from OpenStreetMap. A scan does not send email. Results may be reused for the same domain for up to six hours. Please enter only a public business website.</p>

      <h2>Who processes it for us</h2>
      <p>Our hosting provider, our database and authentication provider, our data and sending provider, and our payment processor. Each processes data only on our instructions.</p>

      <h2>How long we keep it</h2>
      <p>For as long as your account is open, or as long as needed for the purposes above. When you close your account or ask us to, we delete your data unless the law requires us to keep it.</p>

      <h2>Your rights</h2>
      <p>You can ask to see, correct, export or delete your data, or object to how we use it. If you received an email sent through FreshLien and want to know where your details came from or have them removed, write to us and we’ll handle it.</p>

      <h2>Cookies</h2>
      <p>Essential only. See the <Link href="/cookies">cookie policy</Link>.</p>

      <h2>Contact</h2>
      <p>Questions or requests: <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a></p>
    </article>
  );
}
