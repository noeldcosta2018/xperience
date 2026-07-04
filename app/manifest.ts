import type { MetadataRoute } from "next";

// PWA manifest (R4 mobile access): makes Xperience installable to a phone or
// desktop home screen. The web app is already fully responsive; this gives it a
// standalone, app-like launch surface.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Xperience — QF Relationship Intelligence",
    short_name: "Xperience",
    description:
      "Qatar Foundation's relationship intelligence directory: the people and organizations QF knows.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0d0f",
    theme_color: "#8a1538",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
