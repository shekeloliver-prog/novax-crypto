import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Currency Converter",
  description:
    "Free live currency converter with exchange rates for the US dollar, Israeli shekel, euro, pound, yen and 25 more currencies.",
  path: "/currency",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
