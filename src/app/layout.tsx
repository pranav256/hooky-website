import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL, REPO_URL } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Pivocut | Captioned shorts and custom covers",
  description:
    "Turn long videos into captioned shorts with Pivocut. Find moments by topic, correct captions and save named projects in a free, open-source local Studio. Gemini powers AI selection.",
  keywords: [
    "Pivocut",
    "AI video clipper",
    "open source opus clip alternative",
    "vertical video generator",
    "youtube shorts generator",
    "instagram reels generator",
    "faster-whisper",
    "gemini flash",
    "ffmpeg 9:16",
    "hormozi captions",
    "free video clipper",
    "local first video editor",
    "Pranav PK",
    "pranav256",
  ],
  authors: [{ name: "Pranav PK (@pranav256)", url: "https://pranav256.vercel.app" }],
  creator: "Pranav PK (@pranav256)",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Pivocut",
    title: "Pivocut | Captioned shorts and custom covers",
    description:
      "Find moments by topic, correct captions and save named projects. Pivocut is an open-source video clipper with local rendering and Gemini-powered AI selection.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Pivocut. Turn long videos into captioned clips.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pivocut | Captioned shorts and custom covers",
    description:
      "Find moments by topic, correct captions and save named projects. Pivocut is an open-source video clipper with local rendering and Gemini-powered AI selection.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <Script src="/appearance.js" strategy="beforeInteractive" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Pivocut",
              applicationCategory: "MultimediaApplication",
              operatingSystem: "Android, Linux, macOS, Windows",
              isAccessibleForFree: true,
              license: "https://opensource.org/licenses/MIT",
              description:
                "Open-source video clipper with topic-guided selection, editable captions, named local projects and FFmpeg rendering. AI selection uses your Gemini API key.",
              url: SITE_URL,
              codeRepository: REPO_URL,
              author: {
                "@type": "Person",
                "@id": "https://pranav256.vercel.app/#person",
                name: "Pranav PK",
                alternateName: "pranav256",
                url: "https://pranav256.vercel.app",
                sameAs: ["https://github.com/pranav256"],
              },
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
                description:
                  "Free MIT-licensed software. Gemini API pricing and quotas apply to AI selection.",
              },
            }),
          }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
