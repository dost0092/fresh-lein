import { DemoSite } from "@/components/marketing/DemoSite";
import { DemoCalendar } from "@/components/marketing/DemoCalendar";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Book a demo",
  description: "Choose a time for a 30-minute FreshLien demo with the founder. Explore your audience, first email and campaign plan.",
  path: "/demo",
});

export default function DemoPage() {
  return <><DemoSite /><DemoCalendar /></>;
}
