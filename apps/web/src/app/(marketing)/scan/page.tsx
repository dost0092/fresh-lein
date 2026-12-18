import { Scan } from "@/components/marketing/scan/Scan";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Find customers from your website",
  description: "Enter your website. FreshLien reads it, picks who buys, finds matching companies and decision makers, and writes your first email in about a minute.",
  path: "/scan",
});

export default function ScanPage() {
  return <Scan />;
}
