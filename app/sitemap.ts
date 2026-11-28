import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const PAGES: { path: string; changeFrequency: "hourly" | "daily" | "weekly" | "monthly" | "yearly"; priority: number }[] = [
  { path: "/", changeFrequency: "hourly", priority: 1 },
  { path: "/trade", changeFrequency: "daily", priority: 0.9 },
  { path: "/heatmap", changeFrequency: "hourly", priority: 0.8 },
  { path: "/leaderboard", changeFrequency: "hourly", priority: 0.7 },
  { path: "/academy", changeFrequency: "monthly", priority: 0.7 },
  { path: "/currency", changeFrequency: "daily", priority: 0.6 },
  { path: "/subscribe", changeFrequency: "monthly", priority: 0.5 },
  { path: "/about", changeFrequency: "monthly", priority: 0.4 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PAGES.map((p) => ({
    url: `${SITE_URL}${p.path === "/" ? "" : p.path}`,
    lastModified,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
