import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const title = "Helm. Marketing performance command center";
const description =
  "One real-time dashboard that unifies Google Ads, Meta, GA4, Shopify and HubSpot. ROAS and CPA monitoring with automated alerts. Runs on realistic demo data, switches to live by swapping credentials.";

export const metadata: Metadata = {
  metadataBase: new URL("https://helm-demo.vercel.app"),
  title,
  description,
  keywords: [
    "marketing dashboard",
    "ROAS",
    "CPA",
    "marketing engineer",
    "growth analytics",
    "GTM engineering",
  ],
  authors: [{ name: "Octave Alliot-Herbin" }],
  openGraph: {
    title,
    description,
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Helm dashboard" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
