import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Badges and Levels",
  description:
    "Your NovaX badges, XP and level.",
  path: "/achievements",
  index: false,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
