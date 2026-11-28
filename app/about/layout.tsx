import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "About NovaX",
  description:
    "NovaX is a free crypto market dashboard with live prices, paper trading with pretend money, trading duels, badges and a crypto quiz.",
  path: "/about",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
