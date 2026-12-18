import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Markjob Real Estate: own land you can watch grow", template: "%s | Markjob Real Estate" },
  description: "Buy into documented estates on the Lagos–Badagry Expressway, pay in instalments, and track your balance, value and construction progress from one account.",
  openGraph: { siteName: "Markjob Real Estate", images: ["/img/gate.jpg"], locale: "en_NG", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0d2e22", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
