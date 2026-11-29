import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mirvory - متجر الكوتشيات والملابس",
    short_name: "Mirvory",
    description: "متجر متخصص في بيع الكوتشيات الميرور والملابس",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f172a",
    lang: "ar",
    dir: "rtl",
    icons: [
      { src: "/vo-logo-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/vo-logo.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  }
}
