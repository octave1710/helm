import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const title = "Helm. Your AI paid media director, briefed every week.";
const description =
  "Helm unifies Google Ads, Meta, GA4, Shopify and HubSpot, checks the data quality, then writes a decision brief that tells you what to change, why, and the projected impact. Upload your own exports and see it run.";

export const metadata: Metadata = {
  metadataBase: new URL("https://helm-demo.vercel.app"),
  title,
  description,
  keywords: [
    "marketing intelligence",
    "paid media brief",
    "ROAS",
    "CPA",
    "marketing engineer",
    "ad spend optimization",
  ],
  authors: [{ name: "Octave Alliot-Herbin" }],
  openGraph: {
    title,
    description,
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Helm" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  themeColor: "#0a0b0d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
