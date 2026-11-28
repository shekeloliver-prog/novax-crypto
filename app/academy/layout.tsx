import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Crypto Academy Quiz",
  description:
    "Free crypto quiz for beginners: 12 questions on blockchains, wallets, trading terms and staying safe, with an explanation after every answer.",
  path: "/academy",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
