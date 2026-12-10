import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Cormorant_Garamond, EB_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Skotoprigonyevsk — Pop-Up Theatre of The Brothers Karamazov",
  description:
    "Explore Skotoprigonyevsk in an interactive 3D unfolding pop-up book of Dostoevsky's The Brothers Karamazov.",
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
      className={`${cormorant.variable} ${ebGaramond.variable} ${inter.variable}`}
    >
      <body className="font-sans bg-[#0e0806] text-[#f2e6cf] selection:bg-[#d4af68]/30 selection:text-[#fbf6eb]">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
