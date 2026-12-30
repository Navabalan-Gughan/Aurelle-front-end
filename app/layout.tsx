import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const italiana = localFont({ src: "../fonts/italiana.woff2", variable: "--font-italiana", display: "swap" });
const hanken = localFont({ src: "../fonts/hanken-grotesk.woff2", variable: "--font-hanken", weight: "100 900", display: "swap" });

export const metadata: Metadata = {
  title: "AURELLE The Radiance Serum",
  description: "AURELLE, The Radiance Serum. A new dimension of radiance.",
};
export const viewport: Viewport = { themeColor: "#0a0705" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${italiana.variable} ${hanken.variable}`}>
      <body>{children}</body>
    </html>
  );
}
