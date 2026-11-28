import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Crypto Market Heatmap",
  description:
    "Live crypto market heatmap showing all 117 tracked coins colored by 24-hour change, with top gainers, top losers and market breadth.",
  path: "/heatmap",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
