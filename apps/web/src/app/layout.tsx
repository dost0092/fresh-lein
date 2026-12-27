import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { ANNOUNCEMENT } from "@/lib/announce";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/seo";
import { WalkthroughDialog } from "@/components/Walkthrough";
import "./globals.css";
import "./console.css";

// One family. The width axis gives headlines their voice; the interface uses normal width.
const sans = Mona_Sans({ subsets: ["latin"], variable: "--font-mona", axes: ["wdth"] });
// Code samples only.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s · FreshLien" },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_TITLE, description: DEFAULT_DESCRIPTION, locale: "en_US" },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: DEFAULT_DESCRIPTION },
  appleWebApp: { title: SITE_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
};

// Runs before paint: sets the theme (no flash), marks JS as on (enables scroll-in reveals,
// with a 3s fallback that shows everything if the app never hydrates) and collapses the
// announcement bar if it was dismissed.
const headScript = `(function(){var d=document.documentElement;d.classList.add('fl-js');setTimeout(function(){if(!window.__flReveal)d.classList.add('fl-reveal-all')},3000);try{var t=localStorage.getItem('fl-theme');if(t==='system'){d.dataset.themeChoice=t;var m=matchMedia('(prefers-color-scheme: dark)');m.addEventListener('change',function(){if(d.dataset.themeChoice==='system')d.dataset.theme=m.matches?'dark':'light'});d.dataset.theme=m.matches?'dark':'light'}else d.dataset.theme=t==='dark'?'dark':'light';if(localStorage.getItem(${JSON.stringify(ANNOUNCEMENT.key)}))d.classList.add('fl-announce-off')}catch(e){if(!d.dataset.theme)d.dataset.theme='light'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body suppressHydrationWarning>{children}<WalkthroughDialog /></body>
    </html>
  );
}
