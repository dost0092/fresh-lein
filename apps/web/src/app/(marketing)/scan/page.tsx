import { Scan } from "@/components/marketing/scan/Scan";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Find customers from your website",
  description: "Find potential customers for your startup, review matching companies and preview your first email. Free to scan. Nothing is sent.",
  path: "/scan",
});

export default function ScanPage() {
  return <Scan />;
}
