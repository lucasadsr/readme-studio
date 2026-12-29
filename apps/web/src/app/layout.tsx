import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { draftScript } from "@/lib/draft";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `GitHub Profile README Generator | ${SITE_NAME}`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // "./" is the address of each page, without what comes after the question mark
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: "./" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#010409" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script changes attributes of this element before React arrives
    <html lang="en" className={mona.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: draftScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
