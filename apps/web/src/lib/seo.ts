import type { Metadata } from "next";

export const SITE_URL = "https://freshlien.com";
export const SITE_NAME = "FreshLien";
export const SITE_TITLE = `${SITE_NAME} — Raise capital with cold outreach on autopilot`;
export const DEFAULT_DESCRIPTION =
  "Raise capital with cold outreach on autopilot. FreshLien finds investors and property buyers, drafts personal emails and follows up after you approve your campaign.";

// A page that sets its own openGraph replaces the file-based image, so name it explicitly.
const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_TITLE };

/**
 * Per-page metadata: title, description, canonical URL and matching Open Graph / X card
 * fields. The share image comes from app/opengraph-image.tsx for every page.
 */
export function pageMeta({ title, description = DEFAULT_DESCRIPTION, path, noindex }: {
  title?: string; description?: string; path: string; noindex?: boolean;
}): Metadata {
  const ogTitle = title ? `${title} · ${SITE_NAME}` : SITE_TITLE;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, title: ogTitle, description, url: path, locale: "en_US", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [OG_IMAGE.url] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
