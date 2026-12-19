import type { Metadata } from "next";
import { Bricolage_Grotesque, Spline_Sans_Mono } from "next/font/google";

import { Providers } from "@/components/providers";
import "./globals.css";

// One family for the interface and display type (the display treatment sets its
// own width and optical size), and a monospace used only for wire data.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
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
      className={`${bricolage.variable} ${splineMono.variable} h-full`}
    >
      <body className="h-full overflow-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
