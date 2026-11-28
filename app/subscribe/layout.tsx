import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Crypto Digest Newsletter",
  description:
    "Subscribe to the free NovaX Crypto Digest: market mood, Fear & Greed Index, top movers, trending coins, headlines and a crypto lesson in your inbox.",
  path: "/subscribe",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
