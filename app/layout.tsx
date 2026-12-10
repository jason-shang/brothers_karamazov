import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Cormorant_Garamond, EB_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Skotoprigonyevsk — The Lantern Walk & Polyphonic Lens",
  description:
    "Walk first-person through nocturnal Skotoprigonyevsk with a brass oil lantern tuned across Alyosha's, Ivan's, and Dmitri's minds in The Brothers Karamazov.",
  icons: {
    icon: "/static/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${ebGaramond.variable} ${inter.variable} dark`}
    >
      <body className="min-h-screen overflow-hidden bg-[#070910] font-sans text-[#f0e6d2] antialiased selection:bg-[#d8b16a]/30 selection:text-[#fff6e3]">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
