import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Terms of Use",
  description:
    "The terms of using NovaX: simulated trading with play money, no financial advice, accounts, data accuracy and the public leaderboard.",
  path: "/terms",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
