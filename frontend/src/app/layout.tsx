import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Figtree,
  Spline_Sans_Mono,
} from "next/font/google";

import { Analytics } from "@/components/analytics";
import { Providers } from "@/components/providers";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Figtree for the interface, Cormorant Garamond for display type, and a monospace
// used only for wire data.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const splineMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "PUSHAN: online API client for testing REST APIs",
    template: "%s | PUSHAN",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // "./" resolves to the path of the page being rendered.
  alternates: { canonical: "./" },
  // No title or description here, so each page's own values are used.
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US", url: "./" },
  twitter: { card: "summary_large_image" },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export const viewport: Viewport = { themeColor: "#231a15" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${cormorant.variable} ${splineMono.variable} h-full`}
    >
      <body className="h-full overflow-hidden">
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
