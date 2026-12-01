import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { ANNOUNCEMENT } from "@/lib/announce";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
// Long-form text (emails, replies, dossiers, reports) is set in a serif, the way
// Anthropic sets its essays and letters: sans for the interface, serif for the writing.
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif", style: ["normal", "italic"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "FreshLien — Say who. We handle the rest.", template: "%s · FreshLien" },
  description:
    "An outreach agent for founders, dealmakers and sellers. Describe who you need to reach; FreshLien finds them, writes to them, follows up and brings you the replies.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d0e11" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
};

// Runs before paint: sets the theme (no flash), marks JS as on (enables scroll-in reveals,
// with a 3s fallback that shows everything if the app never hydrates) and collapses the
// announcement bar if it was dismissed.
const headScript = `(function(){var d=document.documentElement;d.classList.add('fl-js');setTimeout(function(){if(!window.__flReveal)d.classList.add('fl-reveal-all')},3000);try{var t=localStorage.getItem('fl-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}d.dataset.theme=t;if(localStorage.getItem(${JSON.stringify(ANNOUNCEMENT.key)}))d.classList.add('fl-announce-off')}catch(e){if(!d.dataset.theme)d.dataset.theme='dark'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
