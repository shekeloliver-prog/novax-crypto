import type { Metadata } from "next";

// Once a custom domain is added in Vercel, VERCEL_PROJECT_PRODUCTION_URL
// switches to it automatically, so links and the sitemap follow along.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? (productionHost ? `https://${productionHost}` : "https://novax-crypto.vercel.app")
).replace(/\/+$/, "");

export const SITE_NAME = "NovaX";
export const DEFAULT_TITLE = "NovaX: Live Crypto Prices, Paper Trading & Trading Duels";
export const DEFAULT_DESCRIPTION =
  "Watch live crypto prices for 117 coins, practice trading with free pretend money, challenge friends to 1v1 trading duels, and learn crypto with a free quiz. No real money involved.";

export const OG_IMAGE = {
  url: "/og",
  width: 1200,
  height: 630,
  alt: "NovaX: live crypto prices, paper trading and trading duels",
};

type PageMetaInput = {
  title: string;
  description: string;
  path: string;
  // Pages that only show a sign-in prompt to visitors stay out of search results.
  index?: boolean;
  // Use the title exactly as written, without the " | NovaX" suffix.
  absoluteTitle?: boolean;
};

export function pageMeta({ title, description, path, index = true, absoluteTitle = false }: PageMetaInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    robots: { index, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
      locale: "en_US",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [OG_IMAGE.url] },
  };
}
