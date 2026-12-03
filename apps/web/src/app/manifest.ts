import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FreshLien",
    short_name: "FreshLien",
    description: "Say who. We handle the rest. An outreach agent for founders, dealmakers and sellers.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f7f7f5",
    theme_color: "#1f1f1f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
