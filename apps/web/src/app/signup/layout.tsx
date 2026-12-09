import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Start free",
  description: "Start with 100 free emails. FreshLien finds the people who fit, writes to each one and follows up on autopilot.",
  path: "/signup",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
