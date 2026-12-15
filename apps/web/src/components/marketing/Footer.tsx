import Link from "next/link";
import { Logo } from "@/components/Logo";
import { solutions } from "@/lib/site";
import { Subscribe } from "./Subscribe";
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
      { href: "/book", label: "Book a call" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "mailto:hello@freshlien.com", label: "Contact" },
      { href: "/login", label: "Log in" },
      { href: "/demo", label: "Book a demo" },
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
          <p>Say who you need to reach. FreshLien finds them, writes to them, follows up and hands you the replies.</p>
          <Subscribe />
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
