import type { MetadataRoute } from "next";
import { solutions } from "@/lib/site";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency: "weekly", priority });
  return [
    page("/", 1),
    page("/product", 0.9),
    page("/integrations", 0.8),
    page("/pricing", 0.9),
    page("/demo", 0.8),
    page("/scan", 0.8),
    page("/book", 0.7),
    ...solutions.map((s) => page(`/solutions/${s.slug}`, 0.8)),
    page("/login", 0.3),
    page("/terms", 0.2),
    page("/privacy", 0.2),
    page("/cookies", 0.2),
  ];
}
