import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FreshLien",
    short_name: "FreshLien",
    description: "Raise capital and reach buyers with personal cold emails.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f6f8fb",
    theme_color: "#101b35",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
