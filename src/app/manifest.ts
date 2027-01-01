import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FESTIKIVU",
    short_name: "FESTIKIVU",
    description: "Découvrez les prestataires et préparez vos événements avec FESTIKIVU.",
    lang: "fr-CD",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait-primary",
    background_color: "#FAF8F3",
    theme_color: "#263C2E",
    icons: [
      {
        src: "/icons/festikivu-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/festikivu-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/festikivu-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
