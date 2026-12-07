import { Announcement } from "@/components/marketing/Announcement";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { RevealObserver } from "@/components/marketing/RevealObserver";
import { CookieNotice } from "@/components/marketing/CookieNotice";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Announcement />
      <Nav />
      <main>{children}</main>
      <Footer />
      <RevealObserver />
      <CookieNotice />
    </>
  );
}
