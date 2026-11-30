import type { Metadata } from "next";

export const metadata: Metadata = { title: "Hot leads" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
