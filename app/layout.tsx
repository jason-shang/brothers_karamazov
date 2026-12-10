import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Cormorant_Garamond, EB_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Skotoprigonyevsk — The Karamazov Marionette Theatre",
  description:
    "An interactive 19th-century Russian marionette puppet theatre exploring The Brothers Karamazov.",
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
      <body className="font-sans bg-[#0e0706] text-[#f5ead6] antialiased overflow-hidden selection:bg-[#9c2b2e]/60 selection:text-[#fdf4e3]">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
