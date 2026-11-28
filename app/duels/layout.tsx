import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Trading Duels",
  description:
    "Challenge another player to a head-to-head paper-trading duel on NovaX. Best percent gain wins.",
  path: "/duels",
  index: false,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
