import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Account Settings",
  description:
    "Manage your NovaX account.",
  path: "/settings",
  index: false,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
