import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ title: "Log in", description: "Log back in to your FreshLien workspace.", path: "/login" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
