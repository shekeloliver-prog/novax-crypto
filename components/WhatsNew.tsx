import Link from "next/link";

const FEATURES = [
  {
    href: "/duels",
    emoji: "⚔️",
    title: "Trading Duels",
    text: "Challenge another player to a head-to-head. Best % gain wins.",
  },
  {
    href: "/heatmap",
    emoji: "🔥",
    title: "Market Heatmap",
    text: "See all 117 coins at a glance, colored by who is pumping and dumping.",
  },
  {
    href: "/achievements",
    emoji: "🏅",
    title: "Badges & Levels",
    text: "Unlock 12 badges and level up as you trade, learn, and win.",
  },
  {
    href: "/academy",
    emoji: "🎓",
    title: "Crypto Academy",
    text: "A 12-question quiz that earns you badges while you learn.",
  },
  {
    href: "/leaderboard",
    emoji: "🏆",
    title: "Leaderboard",
    text: "See who has the best paper-trading portfolio in the world.",
  },
  {
    href: "/trade",
    emoji: "📊",
    title: "Portfolio Chart",
    text: "Track your account value over time with your own equity curve.",
  },
];

export function WhatsNew() {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <h2 className="text-sm font-semibold text-zinc-100">What&apos;s new on NovaX</h2>
        <span className="text-[10px] font-semibold uppercase tracking-wide bg-emerald-500 text-black rounded px-1.5 py-0.5">
          2.0
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {FEATURES.map((f) => (
          <Link
            key={f.href + f.title}
            href={f.href}
            className="group rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 hover:border-emerald-500/50 hover:bg-zinc-900 transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <span className="text-lg">{f.emoji}</span>
              {f.title}
              <span className="ml-auto text-zinc-600 group-hover:text-emerald-400">→</span>
            </div>
            <p className="mt-1.5 text-xs text-zinc-400">{f.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
