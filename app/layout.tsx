import type { Metadata } from "next";
import Script from "next/script";
import { site } from "../lib/site";
import "./globals.css";

const title = "Sidefind · Open-source music app directory";
const description = "Find open-source music players for streaming, local libraries, and self-hosted collections.";
const shareImage = "/social/sidefind.jpg";
const shareImageAlt = "Sidefind open-source music app directory with screenshots of Mornye and Feishin.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Sidefind",
    locale: "en_US",
    title,
    description,
    images: [{ url: shareImage, width: 1200, height: 630, type: "image/jpeg", alt: shareImageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: shareImage, alt: shareImageAlt }],
  },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        {/* Vercel counts its own page views, so the server build only reports who is online. */}
        <Script src="https://sheepfold.vercel.app/t.js" data-site="sleeve-index"
          {...(process.env.SIDEFIND_API ? { "data-paths-only": "true" } : { "data-live-only": "true" })} />
      </body>
    </html>
  );
}
