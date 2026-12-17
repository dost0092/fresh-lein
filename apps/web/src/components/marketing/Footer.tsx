import { Facebook, Linkedin } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { solutions } from "@/lib/site";
import styles from "./marketing.module.css";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/#autopilot", label: "Autopilot" },
      { href: "/product", label: "Product tour" },
      { href: "/#pipeline", label: "Pipeline" },
      { href: "/#replies", label: "Inbox" },
      { href: "/#data-room", label: "Data Room" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  { title: "Use cases", links: solutions.map((s) => ({ href: `/solutions/${s.slug}`, label: s.name })) },
  {
    title: "Resources",
    links: [
      { href: "/product#how-it-works", label: "How it works" },
      { href: "/#compare", label: "Why FreshLien" },
      { href: "/integrations", label: "Integrations & MCP" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "mailto:hello@freshlien.com", label: "Contact" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of service" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/cookies", label: "Cookie policy" },
    ],
  },
];

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerTop}`}>
        <div className={styles.footerBrand}>
          <Logo />
          <p>Email outreach for agencies selling AI receptionists. Choose your audience and let Autopilot handle the follow-ups.</p>
          <div><Link href="/demo#schedule" className="btn btn-primary">Book a demo</Link></div>
          <nav aria-label="Follow FreshLien" className={styles.socialLinks}>
            <a
              href="https://www.linkedin.com/company/freshlien/"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
            >
              <Linkedin size={18} aria-hidden="true" />
              LinkedIn
            </a>
            <a
              href="https://www.facebook.com/profile.php?id=61590612976427"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
            >
              <Facebook size={18} aria-hidden="true" />
              Facebook
            </a>
          </nav>
        </div>
        <div className={styles.footerGrid}>
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <h2>{c.title}</h2>
              {c.links.map((l) => (l.href.startsWith("mailto:") || l.href.startsWith("/#")
                ? <a key={l.href} href={l.href}>{l.label}</a>
                : <Link key={l.href} href={l.href}>{l.label}</Link>))}
            </div>
          ))}
        </div>
      </div>
      <div className="container">
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} FreshLien</span>
          <span>Nothing sends without your approval.</span>
        </div>
      </div>
    </footer>
  );
}
