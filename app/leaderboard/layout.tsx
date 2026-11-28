import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Paper Trading Leaderboard",
  description:
    "The NovaX paper-trading leaderboard: see who has the best simulated crypto portfolio, ranked by percent gain since signup.",
  path: "/leaderboard",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
