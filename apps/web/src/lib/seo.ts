import type { Metadata } from "next";

export const SITE_URL = "https://freshlien.com";
export const SITE_NAME = "FreshLien";
export const SITE_TITLE = `${SITE_NAME} — Find customers, investors and property buyers`;
export const DEFAULT_DESCRIPTION =
  "Find the right customers, investors or property buyers, approve a personal email to each, and track every reply through to the deal. Your first 100 emails are free.";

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
