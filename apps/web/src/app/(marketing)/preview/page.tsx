import type { Metadata } from "next";
import { Preview } from "@/components/marketing/Preview";

export const metadata: Metadata = { title: "Your free preview", robots: { index: false } };

// The front page's deck reader opens its result here: who we'd reach and what we'd say, no account.
export default function PreviewPage() {
  return <Preview />;
}
