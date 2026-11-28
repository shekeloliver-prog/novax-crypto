import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { DemoBanner } from "@/components/DemoBanner";
import { TopBar } from "@/components/TopBar";
import { TickerTape } from "@/components/TickerTape";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: DEFAULT_TITLE, template: `%s | ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "crypto prices",
    "live crypto prices",
    "crypto paper trading",
    "crypto trading simulator",
    "practice crypto trading",
    "crypto heatmap",
    "bitcoin price",
    "crypto leaderboard",
    "crypto quiz",
    "currency converter",
  ],
  icons: { icon: "/favicon.ico" },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  // Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel to verify the site in
  // Google Search Console with the "HTML tag" method.
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      inLanguage: "en",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      url: SITE_URL,
      name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <DemoBanner />
        <TopBar />
        <TickerTape />
        {children}
        <footer className="text-center text-xs text-zinc-600 py-6 border-t border-zinc-900 mt-auto flex flex-col items-center gap-2">
          <div className="flex items-center gap-3">
            <Link href="/about" className="hover:text-zinc-400">
              About
            </Link>
            <Link href="/privacy" className="hover:text-zinc-400">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-zinc-400">
              Terms
            </Link>
          </div>
          <p>
            NovaX displays real live market data from Binance&apos;s public API. Trading on NovaX is simulated
            with play money only — no real funds are ever bought, sold, or held.
          </p>
        </footer>
      </body>
    </html>
  );
}
