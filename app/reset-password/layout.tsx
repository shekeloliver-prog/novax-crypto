import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Reset Password",
  description:
    "Reset your NovaX password.",
  path: "/reset-password",
  index: false,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
