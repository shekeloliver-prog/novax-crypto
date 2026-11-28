import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Privacy Policy",
  description:
    "How NovaX handles your data: what we collect, how it is used, cookies, and how to delete your account.",
  path: "/privacy",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
