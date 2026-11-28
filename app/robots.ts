import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Only the API is off limits. Private pages (settings, duels, ...) are kept
// out of Google with a noindex tag instead, which crawlers can only see if
// they're allowed to load the page.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
