import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ title: "Cookie policy", description: "The cookies and local storage FreshLien uses, and why.", path: "/cookies" });

export default function Page() {
  return (
    <article className={`container ${s.prose}`}>
      <h1>Cookie policy</h1>
      <p className="muted">Draft — to be reviewed by counsel before launch. Last updated 8 December 2026.</p>

      <h2>The short version</h2>
      <p>FreshLien uses only what it needs to work: keeping you signed in and remembering a few settings. We run no advertising cookies, no cross-site tracking and no third-party analytics.</p>

      <h2>What we store</h2>
      <ul>
        <li><b>Sign-in cookies.</b> Set by our authentication provider when you log in, so you stay signed in. They end when you sign out or the session expires.</li>
        <li><b>Your theme.</b> Whether the app shows light or dark, kept in your browser’s local storage.</li>
        <li><b>Dismissed notices.</b> Whether you closed the announcement bar or this cookie notice, so we don’t show them again.</li>
      </ul>
      <p>These are strictly necessary for the site to work as you asked, so they don’t need your consent. You can clear them at any time in your browser settings; you’ll be signed out and see the notices again.</p>

      <h2>Third parties</h2>
      <p>When you pay, our payment processor may set its own cookies on its checkout page to prevent fraud. Those are covered by its own policy.</p>

      <h2>Changes and contact</h2>
      <p>If we ever add analytics or anything that isn’t essential, we’ll update this page and ask for your consent first. Questions: <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a>.</p>
    </article>
  );
}
