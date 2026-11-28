import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Crypto Paper Trading",
  description:
    "Free crypto paper trading: start with $8,750 in pretend cash and buy or sell 117 coins at real live prices. Track your portfolio value and climb the leaderboard.",
  path: "/trade",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
