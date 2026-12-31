import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";

const title = "Pivocut Docs | Setup and Studio guide";
const description =
  "Install Pivocut, configure your local Studio, find video moments, correct captions and export clips. Setup, CLI and troubleshooting reference.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: new URL("/docs", SITE_URL).href },
  openGraph: {
    type: "website",
    siteName: "Pivocut",
    title,
    description,
    url: new URL("/docs", SITE_URL).href,
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
