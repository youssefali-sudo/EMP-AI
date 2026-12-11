import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "EMP AI",
    short_name: "EMP AI",
    description: "Your intelligent learning and creation assistant.",
    start_url: "/",
    display: "standalone",
    background_color: "#050D24",
    theme_color: "#071B49",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ]
  };
}
