// Admin segment layout: gives the dashboard its own installable web app
// (manifest, theme colour, icons) without touching the storefront's manifest
// (app/manifest.ts) or its SEO metadata.

import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { AdminPwa } from "@/components/admin/AdminPwa";

export const metadata: Metadata = {
  title: { default: "إدارة MIRVORY", template: "%s | إدارة MIRVORY" },
  applicationName: "MIRVORY Admin",
  manifest: "/admin/manifest.json",
  icons: {
    icon: [{ url: "/icons/admin-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/admin-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "MIRVORY إدارة",
    statusBarStyle: "black-translucent",
  },
  // The panel must never show up in search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <AdminPwa />
    </>
  );
}
