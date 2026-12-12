import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { ANNOUNCEMENT } from "@/lib/announce";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import { WalkthroughDialog } from "@/components/Walkthrough";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });
// Long-form text inside the app (emails, replies, dossiers) is set in a serif. It isn't
// preloaded, so marketing pages that never use it don't download it.
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif", style: ["normal", "italic"], axes: ["opsz"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "FreshLien — Say who. We handle the rest.", template: "%s · FreshLien" },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME, title: "FreshLien — Say who. We handle the rest.", description: DEFAULT_DESCRIPTION, locale: "en_US" },
  twitter: { card: "summary_large_image", title: "FreshLien — Say who. We handle the rest.", description: DEFAULT_DESCRIPTION },
  appleWebApp: { title: SITE_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8fb" },
  ],
};

// Runs before paint: sets the theme (no flash), marks JS as on (enables scroll-in reveals,
// with a 3s fallback that shows everything if the app never hydrates) and collapses the
// announcement bar if it was dismissed.
const headScript = `(function(){var d=document.documentElement;d.classList.add('fl-js');setTimeout(function(){if(!window.__flReveal)d.classList.add('fl-reveal-all')},3000);try{var t=localStorage.getItem('fl-theme');var app=location.pathname.indexOf('/app')===0;if(!app||(t!=='light'&&t!=='dark')){t='light'}d.dataset.theme=t;if(localStorage.getItem(${JSON.stringify(ANNOUNCEMENT.key)}))d.classList.add('fl-announce-off')}catch(e){if(!d.dataset.theme)d.dataset.theme='light'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body suppressHydrationWarning>{children}<WalkthroughDialog /></body>
    </html>
  );
}
