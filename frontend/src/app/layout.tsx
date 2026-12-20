import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Figtree,
  Spline_Sans_Mono,
} from "next/font/google";
import { Providers } from "@/components/providers";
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
  title: "PUSHAN",
  description:
    "PUSHAN is a developer-friendly API testing and documentation platform that helps developers build, test, organize, and understand APIs.",
  openGraph: {
    title: "PUSHAN",
    description: "Navigate every API.",
    siteName: "PUSHAN",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${cormorant.variable} ${splineMono.variable} h-full`}
    >
      <body className="h-full overflow-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
